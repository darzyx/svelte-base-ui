import { untrack } from 'svelte';
import { createAttachmentKey, type Attachment } from 'svelte/attachments';
import {
  useCompositeRootContext,
  type HighlightSignal,
} from './CompositeRootContext.svelte.js';
import type { HTMLProps } from '../../types/index.js';

export interface CreateCompositeItemOptions<Metadata = any> {
  metadata?: () => Metadata | undefined;
  /**
   * When true, returns inert defaults if no `CompositeRootContext` is present.
   */
  optional?: boolean | undefined;
}

export interface CreateCompositeItemReturnValue {
  readonly isHighlighted: boolean;
  readonly index: number;
  readonly inComposite: boolean;
  readonly compositeAttachment: Attachment<HTMLElement>;
  /**
   * Returns composite props (including the stable Symbol attachment key) to place first in
   * `<Render props={[composite.getProps(), ...]} />`, matching upstream `CompositeItem`.
   */
  getProps: () => HTMLProps;
}

/**
 * Svelte 5 port of upstream `useCompositeItem` with O(1) identity-keyed highlight reactivity.
 */
export function createCompositeItem<Metadata = any>(
  options: CreateCompositeItemOptions<Metadata> = {},
): CreateCompositeItemReturnValue {
  const ctx = useCompositeRootContext(options.optional as true);
  const attachmentKey = createAttachmentKey();

  let itemEl = $state.raw<HTMLElement | null>(null);
  let slot = $state.raw<HighlightSignal | null>(null);

  const compositeAttachment: Attachment<HTMLElement> = (node) => {
    if (!ctx) {
      return undefined;
    }

    const initialMeta = untrack(() => options.metadata?.());
    const unregister = ctx.registerElement(node, initialMeta);
    const elementSlot = ctx.getHighlightSlot(node);

    untrack(() => {
      itemEl = node;
      slot = elementSlot;
    });

    $effect(() => {
      if (options.metadata) {
        const nextMeta = options.metadata();
        ctx.updateMetadata(node, nextMeta);
      }
    });

    return () => {
      unregister();
      untrack(() => {
        if (itemEl === node) {
          itemEl = null;
          slot = null;
        }
      });
    };
  };

  function handleFocus(): void {
    if (!ctx || !itemEl) {
      return;
    }
    const idx = ctx.getIndex(itemEl);
    if (idx !== -1) {
      ctx.onHighlightedIndexChange(idx);
    }
  }

  function handleMouseMove(): void {
    if (!ctx || !ctx.highlightItemOnHover || !itemEl) {
      return;
    }
    const isDisabled =
      itemEl.hasAttribute('disabled') || itemEl.getAttribute('aria-disabled') === 'true';
    if (!slot?.highlighted && !isDisabled) {
      itemEl.focus();
    }
  }

  function getProps(): HTMLProps {
    if (!ctx) {
      return {};
    }
    return {
      [attachmentKey]: compositeAttachment,
      tabindex: slot?.highlighted ? 0 : -1,
      onfocus: handleFocus,
      onmousemove: handleMouseMove,
    };
  }

  return {
    get isHighlighted() {
      return slot?.highlighted ?? false;
    },
    get index() {
      return ctx ? ctx.getIndex(itemEl) : -1;
    },
    get inComposite() {
      return ctx !== undefined;
    },
    compositeAttachment,
    getProps,
  };
}
