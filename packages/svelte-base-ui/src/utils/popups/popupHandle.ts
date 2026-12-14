import { untrack } from 'svelte';
import { AnimationFrame } from '../animationFrame.svelte.js';
import { isDev } from '../env.js';
import {
  createChangeEventDetails,
  type BaseUIChangeEventDetails,
} from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type { PopupTriggerMap } from './popupTriggerMap.js';

export interface PopupHandleStoreProvider<HandleStore> {
  readonly store: HandleStore;
  readonly serverStore: HandleStore;
  subscribeStore(listener: () => void): () => void;
}

export interface PopupHandleStoreWithTriggers {
  readonly context: { readonly triggerElements: PopupTriggerMap };
}

export interface PopupHandleStoreWithOpen extends PopupHandleStoreWithTriggers {
  setOpen(
    open: boolean,
    eventDetails: BaseUIChangeEventDetails<typeof REASONS.imperativeAction>,
  ): void;
}

/**
 * Shared implementation for popup handles that coordinate detached triggers with a mounted root.
 */
export class BasePopupHandle<
  HandleStore extends PopupHandleStoreWithTriggers,
  Store extends HandleStore & PopupHandleStoreWithOpen,
> {
  private readonly attachedStores: Store[] = [];
  private attachedStoreValue: Store | null = null;
  private readonly storeListeners = new Set<() => void>();
  private overlapWarningFrame?: AnimationFrame;

  constructor(
    protected readonly fallbackStore: HandleStore,
    private readonly componentName: string,
    private readonly throwOnMissingTrigger: boolean = true,
  ) {}

  protected get attachedStore(): Store | null {
    return this.attachedStoreValue;
  }

  get store(): HandleStore {
    return this.attachedStoreValue ?? this.fallbackStore;
  }

  get serverStore(): HandleStore {
    return this.fallbackStore;
  }

  subscribeStore(listener: () => void): () => void {
    this.storeListeners.add(listener);
    return () => {
      this.storeListeners.delete(listener);
    };
  }

  attachStore(newStore: Store): () => void {
    this.attachedStores.push(newStore);
    this.setActiveStore(newStore);

    if (isDev() && this.attachedStores.length > 1) {
      (this.overlapWarningFrame ??= AnimationFrame.create()).request(() => {
        if (this.attachedStores.length > 1) {
          console.warn(
            'Base UI: A handle is attached to more than one mounted root at the same time. ' +
              'The most recently mounted root takes over and the previous one stops being controlled by the handle. ' +
              'A handle should be used by a single root that stays mounted for the lifetime of the handle.',
          );
        }
      });
    }

    return () => {
      const index = this.attachedStores.lastIndexOf(newStore);
      if (index !== -1) {
        this.attachedStores.splice(index, 1);
      }
      this.setActiveStore(this.attachedStores[this.attachedStores.length - 1] ?? null);
    };
  }

  private setActiveStore(store: Store | null): void {
    if (this.attachedStoreValue !== store) {
      this.attachedStoreValue = store;
      untrack(() => {
        this.storeListeners.forEach((listener) => {
          listener();
        });
      });
    }
  }

  protected openByTrigger(triggerId: string | null | undefined): void {
    const attachedStore = this.attachedStore;

    if (attachedStore === null) {
      if (isDev()) {
        console.warn(
          `Base UI: ${this.componentName}Handle.open() was called while no root using this handle is mounted. ` +
            'The call was ignored; mount a root with this handle before opening it imperatively.',
        );
      }
      return;
    }

    let triggerElement: Element | undefined;
    if (triggerId) {
      for (let i = this.attachedStores.length - 1; i >= 0 && !triggerElement; i -= 1) {
        triggerElement = this.attachedStores[i]!.context.triggerElements.getById(triggerId);
      }
      triggerElement ??= this.fallbackStore.context.triggerElements.getById(triggerId);
    }

    if (triggerId && !triggerElement) {
      if (this.throwOnMissingTrigger) {
        throw new Error(
          `Base UI: ${this.componentName}Handle.open() was called with the trigger id "${triggerId}", ` +
            'but no matching trigger is registered with this handle. ' +
            'An anchored popup cannot open without a trigger to anchor to. ' +
            `Pass the id of a mounted ${this.componentName}.Trigger that has this handle set on its "handle" prop.`,
        );
      }

      if (isDev()) {
        console.warn(
          `Base UI: ${this.componentName}Handle.open: No trigger found with id "${triggerId}". ` +
            'The popup will open, but the trigger will not be associated with it.',
        );
      }
    }

    attachedStore.setOpen(
      true,
      createChangeEventDetails(REASONS.imperativeAction, undefined, triggerElement),
    );
  }

  protected closePopup(): void {
    const attachedStore = this.attachedStore;

    if (attachedStore === null) {
      if (isDev()) {
        console.warn(
          `Base UI: ${this.componentName}Handle.close() was called while no root using this handle is mounted. ` +
            'The call was ignored.',
        );
      }
      return;
    }

    attachedStore.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
  }
}
