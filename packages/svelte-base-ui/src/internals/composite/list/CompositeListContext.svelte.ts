import { createContext, type Snippet } from 'svelte';
import type { CompositeMetadata } from '../CompositeRootContext.svelte.js';

export interface CompositeListRefObject<T> {
  current: T;
}

export interface CompositeListRegistration<Metadata> {
  metadata: Metadata | null;
  index: number | null;
  label: string | null | undefined;
  textRef: CompositeListRefObject<HTMLElement | null> | undefined;
}

export interface CompositeListContextValue<Metadata = any> {
  register: (node: Element, registration: CompositeListRegistration<Metadata>) => void;
  unregister: (node: Element) => void;
  subscribeMapChange: (
    fn: (map: Map<Element, CompositeMetadata<Metadata>>) => void,
  ) => () => void;
  nextIndexRef: CompositeListRefObject<number>;
}

export interface CompositeListState {}

export interface CompositeListProps<Metadata = any> {
  children?: Snippet | undefined;
  /**
   * A ref to the list of HTML elements, ordered by their index.
   * Explicit indexes can leave empty slots in the array.
   */
  elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
  /**
   * A ref to the list of element labels, ordered by their index.
   */
  labelsRef?: CompositeListRefObject<Array<string | null>> | undefined;
  onMapChange?: ((newMap: Map<Element, CompositeMetadata<Metadata>>) => void) | undefined;
}

const DEFAULT_CONTEXT: CompositeListContextValue<any> = {
  register: () => {},
  unregister: () => {},
  subscribeMapChange: () => () => {},
  nextIndexRef: { current: 0 },
};

const [getCompositeListContextInternal, setCompositeListContextInternal] =
  createContext<CompositeListContextValue<any>>();

export function setCompositeListContext<Metadata = any>(
  value: CompositeListContextValue<Metadata>,
): void {
  setCompositeListContextInternal(value as CompositeListContextValue<any>);
}

export function useCompositeListContext<Metadata = any>(): CompositeListContextValue<Metadata> {
  try {
    return (
      (getCompositeListContextInternal() as CompositeListContextValue<Metadata> | undefined) ??
      DEFAULT_CONTEXT
    );
  } catch {
    return DEFAULT_CONTEXT;
  }
}
