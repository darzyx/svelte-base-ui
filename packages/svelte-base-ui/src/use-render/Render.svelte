<script
  lang="ts"
  generics="State extends Record<string, any> = Record<string, any>, El extends Element = HTMLElement"
>
  import { untrack } from 'svelte';
  import { createAttachmentKey, type Attachment } from 'svelte/attachments';
  import { getStateAttributesProps } from '../internals/getStateAttributesProps.js';
  import { mergePropsN } from '../merge-props/index.js';
  import { resolveClassProp, resolveStyleProp } from '../utils/style.js';
  import type { RenderProps } from './types.js';

  const VOID_ELEMENTS = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ]);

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
    wrapProps,
    attachment,
    enabled = true,
    children,
  }: RenderProps<State, El> = $props();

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

  const isVoidElement = $derived(VOID_ELEMENTS.has(String(defaultTagName)));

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

    const baseMerged = mergePropsN([
      stateAttributes,
      ...internalProps,
      externalProps,
      trailingProps,
    ]);

    return wrapProps ? wrapProps(baseMerged) : baseMerged;
  });
</script>

{#if enabled}
  {#if render}
    {@render render(mergedProps, componentState)}
  {:else if isVoidElement}
    <svelte:element this={defaultTagName} {...mergedProps} />
  {:else}
    <svelte:element this={defaultTagName} {...mergedProps}>
      {@render children?.()}
    </svelte:element>
  {/if}
{/if}
