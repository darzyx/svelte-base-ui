import { createAttachmentKey, type Attachment } from 'svelte/attachments';
import type { ClassProp, StyleProp } from '../types/index.js';
import {
  getStateAttributesProps,
  type StateAttributesMapping,
} from '../internals/getStateAttributesProps.js';
import { mergePropsN } from '../merge-props/index.js';
import { resolveClassProp, resolveStyleProp } from '../utils/style.js';

export interface UseRenderParameters<
  State extends Record<string, any> = Record<string, any>,
  El extends Element = HTMLElement,
> {
  state?: () => State;
  stateAttributesMapping?: StateAttributesMapping<State> | undefined;
  class?: () => ClassProp<State> | undefined;
  style?: () => StyleProp<State> | undefined;
  onRef?: ((node: El | null) => void) | undefined;
  attachment?: Attachment<El> | undefined;
  props?: () => Array<Record<PropertyKey, any> | undefined>;
}

export interface UseRenderReturnValue<State extends Record<string, any> = Record<string, any>> {
  readonly props: Record<PropertyKey, any>;
  readonly state: State;
}

/**
 * Public Svelte 5 helper for custom component authors building Base UI-compatible primitives.
 * Computes merged spreadable `props` (including state `data-*` attributes, resolved `class`
 * string, serialized `style`, and stable `createAttachmentKey()` ref/attachment bindings).
 *
 * Do not destructure the returned object if you want `props` and `state` to stay reactive.
 */
export function useRender<
  State extends Record<string, any> = Record<string, any>,
  El extends Element = HTMLElement,
>(parameters: UseRenderParameters<State, El> = {}): UseRenderReturnValue<State> {
  const refKey = createAttachmentKey();
  const refAttachment: Attachment<El> = (node) => {
    parameters.onRef?.(node);
    return () => {
      parameters.onRef?.(null);
    };
  };

  const extraKey = createAttachmentKey();
  const extraAttachment: Attachment<El> = (node) => {
    const cleanup = parameters.attachment?.(node);
    return () => {
      cleanup?.();
    };
  };

  const currentState = $derived((parameters.state ? parameters.state() : {}) as State);

  const currentProps = $derived.by(() => {
    const state = currentState;
    const stateAttributes = getStateAttributesProps(state, parameters.stateAttributesMapping);
    const resolvedClass = resolveClassProp(parameters.class?.(), state);
    const resolvedStyle = resolveStyleProp(parameters.style?.(), state);

    const trailing: Record<PropertyKey, any> = {};
    if (parameters.onRef) {
      trailing[refKey] = refAttachment;
    }
    if (parameters.attachment) {
      trailing[extraKey] = extraAttachment;
    }
    if (resolvedClass !== undefined) {
      trailing.class = resolvedClass;
    }
    if (resolvedStyle !== undefined) {
      trailing.style = resolvedStyle;
    }

    return mergePropsN([stateAttributes, ...(parameters.props?.() ?? []), trailing]);
  });

  return {
    get props() {
      return currentProps;
    },
    get state() {
      return currentState;
    },
  };
}
