import type { Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { ClassProp, ElementTagName, RenderSnippet, StyleProp } from '../types/index.js';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';

export type RenderPropEntry =
  | Record<PropertyKey, any>
  | ((props: Record<PropertyKey, any>) => Record<PropertyKey, any>)
  | undefined;

export interface RenderProps<
  S extends Record<string, any> = Record<string, any>,
  E extends Element = HTMLElement,
> {
  defaultTagName?: ElementTagName | undefined;
  render?: RenderSnippet<Record<string, any>, S> | undefined;
  state?: S | undefined;
  stateAttributesMapping?: StateAttributesMapping<S> | undefined;
  class?: ClassProp<S> | undefined;
  style?: StyleProp<S> | undefined;
  ref?: E | null | undefined;
  onRef?: ((node: E | null) => void) | undefined;
  /**
   * Ordered list of prop objects and prop-getter functions merged left-to-right via `mergePropsN`
   * (matching upstream `useRenderElement`'s `props` parameter). Consumer `restProps` should be
   * placed at its exact upstream precedence position.
   */
  props?: RenderPropEntry | RenderPropEntry[] | undefined;
  attachment?: Attachment<E> | undefined;
  enabled?: boolean | undefined;
  children?: Snippet | undefined;
}
