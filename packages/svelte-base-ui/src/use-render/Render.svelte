<script
  lang="ts"
  generics="State extends Record<string, any> = Record<string, any>, El extends Element = HTMLElement"
>
  import { untrack, type Snippet } from 'svelte';
  import { createAttachmentKey, type Attachment } from 'svelte/attachments';
  import type {
    ClassProp,
    ElementTagName,
    RenderSnippet,
    StyleProp,
  } from '../types/index.js';
  import {
    getStateAttributesProps,
    type StateAttributesMapping,
  } from '../internals/getStateAttributesProps.js';
  import { mergePropsN } from '../merge-props/index.js';
  import { resolveClassProp, resolveStyleProp } from '../utils/style.js';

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
     * Internal Base UI props objects/getters merged before user props.
     */
    internalProps?: Array<Record<PropertyKey, any> | ((props: Record<PropertyKey, any>) => Record<PropertyKey, any>) | undefined> | undefined;
    /**
     * External user rest props merged after internal props (rightmost precedence).
     */
    externalProps?: Record<PropertyKey, any> | undefined;
    /**
     * Stable attachment function(s) created once at component init.
     * Attached via a stable Symbol key created once per Render instance so reactive prop
     * updates never tear down and re-run attachments (ADR 003).
     */
    attachment?: Attachment<E> | undefined;
    enabled?: boolean | undefined;
    children?: Snippet | undefined;
  }

  let {
    defaultTagName = 'div',
    render,
    state: componentState = {} as State,
    stateAttributesMapping,
    class: classProp,
    style: styleProp,
    ref = $bindable<El | null | undefined>(),
    onRef,
    internalProps = [],
    externalProps,
    attachment,
    enabled = true,
    children,
  }: RenderProps<State, El> = $props();

  // Created ONCE per component instance so Svelte 5 `{@attach}` never tears down on state changes.
  const refAttachmentKey = createAttachmentKey();
  const refAttachment: Attachment<El> = (node) => {
    untrack(() => {
      ref = node;
      onRef?.(node);
    });
    return () => {
      untrack(() => {
        ref = null;
        onRef?.(null);
      });
    };
  };

  const customAttachmentKey = createAttachmentKey();
  const customAttachment: Attachment<El> = (node) => {
    const fn = untrack(() => attachment);
    const cleanup = fn?.(node);
    return () => {
      cleanup?.();
    };
  };

  const mergedProps = $derived.by(() => {
    if (!enabled) {
      return {};
    }

    const stateAttributes = getStateAttributesProps(componentState, stateAttributesMapping);
    const resolvedClass = resolveClassProp(classProp, componentState);
    const resolvedStyle = resolveStyleProp(styleProp, componentState);

    const trailingProps: Record<PropertyKey, any> = {
      [refAttachmentKey]: refAttachment,
    };
    if (attachment) {
      trailingProps[customAttachmentKey] = customAttachment;
    }
    if (resolvedClass !== undefined) {
      trailingProps.class = resolvedClass;
    }
    if (resolvedStyle !== undefined) {
      trailingProps.style = resolvedStyle;
    }

    return mergePropsN([
      stateAttributes,
      ...internalProps,
      externalProps,
      trailingProps,
    ]);
  });
</script>

{#if enabled}
  {#if render}
    {@render render(mergedProps, componentState)}
  {:else}
    <svelte:element this={defaultTagName} {...mergedProps}>
      {@render children?.()}
    </svelte:element>
  {/if}
{/if}
