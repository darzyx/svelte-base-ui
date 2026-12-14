<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useCSPContext } from '../../internals/csp-context/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import {
    scrollAreaOverflowStateMapping,
    useScrollAreaRootContext,
  } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaViewportProps } from '../types.js';

  const DISABLE_SCROLLBAR_CLASS = 'base-ui-disable-scrollbar';
  const OVERFLOW_EDGE_VARS = [
    '--scroll-area-overflow-x-start',
    '--scroll-area-overflow-x-end',
    '--scroll-area-overflow-y-start',
    '--scroll-area-overflow-y-end',
  ];

  let overflowVarsRegistered = false;
  function removeCSSVariableInheritance(): void {
    if (overflowVarsRegistered || platform.engine.webkit) {
      return;
    }
    if (typeof CSS !== 'undefined' && 'registerProperty' in CSS) {
      for (const name of OVERFLOW_EDGE_VARS) {
        try {
          CSS.registerProperty({
            name,
            syntax: '<length>',
            inherits: false,
            initialValue: '0px',
          });
        } catch {
          // Ignore already-registered property
        }
      }
    }
    overflowVarsRegistered = true;
  }

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaViewportProps = $props();

  const area = useScrollAreaRootContext();
  const csp = useCSPContext();

  function ensureDisableScrollbarStyle(node: HTMLElement): void {
    if (csp.disableStyleElements) return;
    const rootNode = node.getRootNode();
    const target: ShadowRoot | HTMLHeadElement | null =
      typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot
        ? rootNode
        : ownerDocument(node).head;
    if (!target || target.querySelector('style[data-base-ui-disable-scrollbar]')) {
      return;
    }
    const doc = ownerDocument(node);
    const styleEl = doc.createElement('style');
    styleEl.setAttribute('data-base-ui-disable-scrollbar', '');
    if (csp.nonce) {
      styleEl.nonce = csp.nonce;
    }
    styleEl.textContent = `.${DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}.${DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}`;
    target.appendChild(styleEl);
  }

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    removeCSSVariableInheritance();
    ensureDisableScrollbarStyle(node);
    untrack(() => {
      area.setViewportElement(node);
    });
    return () => {
      untrack(() => {
        if (area.viewportElement === node) {
          area.setViewportElement(null);
        }
      });
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
      class: DISABLE_SCROLLBAR_CLASS,
      tabindex: area.hasOverflowX || area.hasOverflowY ? 0 : undefined,
      onscroll: area.handleScroll,
      style: {
        overflow: 'scroll',
        scrollbarWidth: 'none',
      },
    },
    restProps,
  ]);
</script>

<svelte:head>
  {#if !csp.disableStyleElements}
    {@html `<style${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''} data-base-ui-disable-scrollbar>.${DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}.${DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}</style>`}
  {/if}
</svelte:head>

<Render
  defaultTagName="div"
  {render}
  state={area.state}
  stateAttributesMapping={scrollAreaOverflowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={viewportAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
