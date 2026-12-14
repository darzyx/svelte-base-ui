import { createContext } from 'svelte';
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
  registerControlId: () => {},
  resetControlId: () => {},
  labelId: undefined,
  setLabelId: () => {},
  messageIds: [],
  setMessageIds: () => {},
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

export function createLabelableId(
  getId: () => string | undefined,
  defaultId: string,
  getImplicit: () => boolean = () => false,
): () => string {
  const ctx = useLabelableContext();
  const source = Symbol('labelable-control');

  $effect.pre(() => {
    const id = getId() ?? defaultId;
    const implicit = getImplicit();
    if (implicit) {
      ctx.registerControlId(source, null);
    } else {
      ctx.registerControlId(source, id);
    }
    return () => {
      ctx.registerControlId(source, undefined);
    };
  });

  return () => getId() ?? ctx.controlId ?? defaultId;
}
