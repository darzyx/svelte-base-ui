<script
  lang="ts"
  generics="State extends Record<string, any> = Record<string, any>, El extends Element = HTMLElement"
>
  import { untrack } from 'svelte';
  import { createAttachmentKey, type Attachment } from 'svelte/attachments';
  import { getStateAttributesProps } from '../internals/getStateAttributesProps.js';
  import { mergeClassNames, mergeProps, mergePropsN } from '../merge-props/index.js';
  import {
    mergeStyles,
    parseStyleToMap,
    resolveClassProp,
    resolveStyleProp,
  } from '../utils/style.js';
  import type { RenderProps } from './types.js';

  const IS_BROWSER = typeof window !== 'undefined';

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
    props,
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

  const styleAttachmentKey = createAttachmentKey();
  const styleAttachment: Attachment<El> = (node) => {
    const applied = new Map<string, string>();
    const styleDecl = (node as unknown as HTMLElement).style;
    if (!styleDecl) {
      return undefined;
    }

    $effect.pre(() => {
      const nextMap = resolvedStyleMap;

      for (const [prop] of applied) {
        if (!nextMap.has(prop)) {
          styleDecl.removeProperty(prop);
          applied.delete(prop);
        }
      }

      for (const [prop, val] of nextMap) {
        if (applied.get(prop) === val) {
          continue;
        }
        const importantMatch = /\s*!important\s*$/i.exec(val);
        if (importantMatch) {
          styleDecl.setProperty(prop, val.slice(0, importantMatch.index).trim(), 'important');
        } else {
          styleDecl.setProperty(prop, val);
        }
        applied.set(prop, val);
      }
    });

    return () => {
      applied.clear();
    };
  };

  const isVoidElement = $derived(VOID_ELEMENTS.has(String(defaultTagName)));

  const computed = $derived.by(() => {
    if (!enabled) {
      return { outProps: {} as Record<PropertyKey, any>, styleMap: new Map<string, string>() };
    }

    const stateAttributes = getStateAttributesProps(componentState, stateAttributesMapping);
    const resolvedProps = props
      ? Array.isArray(props)
        ? mergePropsN(props)
        : mergeProps(undefined, props)
      : undefined;

    const outProps: Record<PropertyKey, any> = { ...stateAttributes };
    if (resolvedProps) {
      for (const key of Reflect.ownKeys(resolvedProps)) {
        outProps[key] = resolvedProps[key];
      }
    }

    outProps[refAttachmentKey] = refAttachment;
    if (attachment) {
      outProps[customAttachmentKey] = customAttachment;
    }

    const resolvedClass = resolveClassProp(classProp, componentState);
    if (resolvedClass !== undefined) {
      outProps.class = mergeClassNames(outProps.class, resolvedClass);
    }

    const resolvedStyle = resolveStyleProp(styleProp, componentState);
    const combinedStyle =
      resolvedStyle !== undefined
        ? mergeStyles(outProps.style, resolvedStyle)
        : outProps.style !== undefined
          ? mergeStyles(outProps.style, undefined)
          : undefined;

    const styleMap = new Map<string, string>();
    if (IS_BROWSER) {
      if (combinedStyle !== undefined) {
        parseStyleToMap(combinedStyle, styleMap);
      }
      // On the client, apply Render-owned CSS properties individually via `styleAttachment`
      // so reactive style updates never overwrite imperative styles (e.g. Floating UI CSS vars,
      // safePolygon pointer-events, or auto-resize popup dimensions).
      delete outProps.style;
      outProps[styleAttachmentKey] = styleAttachment;
    } else if (combinedStyle !== undefined) {
      outProps.style = combinedStyle;
    }

    if (!render) {
      if (defaultTagName === 'button' && outProps.type === undefined) {
        outProps.type = 'button';
      } else if (defaultTagName === 'img' && outProps.alt === undefined) {
        outProps.alt = '';
      }
    }

    return { outProps, styleMap };
  });

  const mergedProps = $derived(computed.outProps);
  const resolvedStyleMap = $derived(computed.styleMap);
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
