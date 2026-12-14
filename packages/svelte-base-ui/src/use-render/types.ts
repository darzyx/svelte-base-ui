import type { Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import type { ClassProp, ElementTagName, RenderSnippet, StyleProp } from '../types/index.js';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';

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
  internalProps?:
    | Array<
        | Record<PropertyKey, any>
        | ((props: Record<PropertyKey, any>) => Record<PropertyKey, any>)
        | undefined
      >
    | undefined;
  externalProps?: Record<PropertyKey, any> | undefined;
  /**
   * Optional post-merge wrapper (e.g. `getButtonProps` from `createButton`) that runs after
   * `externalProps` so disabled guards wrap consumer handlers while preserving `preventBaseUIHandler`.
   */
  wrapProps?: ((props: Record<PropertyKey, any>) => Record<PropertyKey, any>) | undefined;
  attachment?: Attachment<E> | undefined;
  enabled?: boolean | undefined;
  children?: Snippet | undefined;
}
