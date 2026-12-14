import { createContext, untrack } from 'svelte';
import { NOOP } from '../noop.js';
import type { HTMLProps } from '../../types/index.js';

export interface LabelableContextValue {
  readonly controlId: string | null | undefined;
  registerControlId: (source: symbol, id: string | null | undefined) => void;
  resetControlId: () => void;
  readonly labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
  readonly messageIds: readonly string[];
  setMessageIds: (updater: (prev: string[]) => string[]) => void;
  getDescriptionProps: (externalProps?: HTMLProps) => HTMLProps;
}

const DEFAULT_LABELABLE_CONTEXT: LabelableContextValue = {
  controlId: undefined,
  registerControlId: NOOP,
  resetControlId: NOOP,
  labelId: undefined,
  setLabelId: NOOP,
  messageIds: [],
  setMessageIds: NOOP,
  getDescriptionProps: (externalProps = {}) => externalProps,
};

const [getLabelableInternal, setLabelableInternal] = createContext<LabelableContextValue>();

export function setLabelableContext(value: LabelableContextValue): void {
  setLabelableInternal(value);
}

export function useLabelableContext(): LabelableContextValue {
  try {
    return getLabelableInternal() ?? DEFAULT_LABELABLE_CONTEXT;
  } catch {
    return DEFAULT_LABELABLE_CONTEXT;
  }
}

export interface CreateLabelableIdOptions {
  /**
   * Getter returning the control's explicit `id`, `null` to suppress `<label for>`,
   * or `undefined` to use the provider's fallback id.
   */
  id?: () => string | null | undefined;
  /**
   * Whether this control owns the label association of its labelable scope.
   * @default true
   */
  enabled?: () => boolean;
  /**
   * Component-unique fallback id (derived from `$props.id()`, distinct from any root id).
   */
  defaultId: string;
}

/**
 * Svelte 5 port of upstream `useLabelableId`.
 * Registers explicit control IDs with the nearest `LabelableProvider`, resets on id-less
 * replacement, and lets the provider's id win pre-registration so SSR markup stays associated.
 */
export function createLabelableId(options: CreateLabelableIdOptions): () => string {
  const ctx = useLabelableContext();
  const source = Symbol('labelable-control');
  let hasRegistered = false;
  let hadExplicitId = false;

  function unregisterControlId(): void {
    if (!hasRegistered || ctx.registerControlId === NOOP) {
      return;
    }
    hasRegistered = false;
    ctx.registerControlId(source, undefined);
  }

  $effect.pre(() => {
    const enabled = options.enabled ? options.enabled() : true;
    if (!enabled || ctx.registerControlId === NOOP) {
      unregisterControlId();
      return;
    }

    const id = options.id?.();
    let nextId: string | null | undefined;

    if (id !== undefined) {
      hadExplicitId = true;
      nextId = id;
    } else if (hadExplicitId) {
      nextId = options.defaultId;
    } else {
      ctx.resetControlId();
      return;
    }

    if (nextId === undefined) {
      unregisterControlId();
      return;
    }

    hasRegistered = true;
    ctx.registerControlId(source, nextId);
  });

  $effect.pre(() => {
    return unregisterControlId;
  });

  return () => {
    const enabled = options.enabled ? options.enabled() : true;
    const explicitId = options.id?.();
    return (enabled ? ctx.controlId : undefined) ?? explicitId ?? options.defaultId;
  };
}

export interface CreateLabelableProviderOptions {
  defaultId: string;
  initialControlId?: string | null | undefined;
}

/**
 * Creates and provides a `LabelableContext` directly within a component's setup script
 * (avoiding extra renderless wrapper components and nested `$props.id()` hydration markers).
 */
export function createLabelableProvider(
  options: CreateLabelableProviderOptions,
): LabelableContextValue {
  const { defaultId, initialControlId } = options;
  const parent = useLabelableContext();

  let controlIdState = $state<string | null | undefined>(
    initialControlId !== undefined ? initialControlId : defaultId,
  );
  let labelId = $state<string | undefined>(undefined);
  let messageIds = $state<string[]>([]);

  const registrations = new Map<symbol, string | null>();

  function registerControlId(source: symbol, nextId: string | null | undefined): void {
    untrack(() => {
      if (nextId === undefined) {
        registrations.delete(source);
      } else {
        registrations.set(source, nextId);
      }

      if (registrations.size === 0) {
        controlIdState = defaultId;
        return;
      }

      let nextControlId: string | null | undefined;
      for (const id of registrations.values()) {
        if (id === controlIdState) {
          return;
        }
        if (nextControlId === undefined) {
          nextControlId = id;
        }
      }
      controlIdState = nextControlId;
    });
  }

  function resetControlId(): void {
    untrack(() => {
      if (registrations.size === 0) {
        controlIdState = defaultId;
      }
    });
  }

  function getDescriptionProps(externalProps: HTMLProps = {}): HTMLProps {
    const existing = externalProps['aria-describedby'];
    const ids = existing ? String(existing).split(' ').filter(Boolean) : [];
    ids.push(...parent.messageIds, ...messageIds);

    return {
      ...externalProps,
      'aria-describedby': Array.from(new Set(ids)).join(' ') || undefined,
    };
  }

  const contextValue: LabelableContextValue = {
    get controlId() {
      return controlIdState === undefined ? defaultId : controlIdState;
    },
    registerControlId,
    resetControlId,
    get labelId() {
      return labelId;
    },
    setLabelId(id) {
      untrack(() => {
        labelId = id;
      });
    },
    get messageIds() {
      return messageIds;
    },
    setMessageIds(updater) {
      untrack(() => {
        const next = updater(messageIds);
        if (next !== messageIds) {
          messageIds = next;
        }
      });
    },
    getDescriptionProps,
  };

  setLabelableContext(contextValue);
  return contextValue;
}
