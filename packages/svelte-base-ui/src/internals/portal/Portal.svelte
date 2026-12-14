<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { ownerDocument } from '../../utils/owner.js';

  export type PortalContainer = HTMLElement | ShadowRoot | null | undefined;

  export interface PortalProps {
    /**
     * Target container into which the portal node is moved. Defaults to `document.body`.
     */
    container?: PortalContainer;
    /**
     * Optional bindable reference to the portal wrapper node.
     */
    ref?: HTMLDivElement | null | undefined;
    /**
     * Extra attributes to place on the portal wrapper (e.g. `data-base-ui-portal`).
     */
    children?: Snippet | undefined;
    [key: string]: any;
  }

  let {
    container,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PortalProps = $props();

  // Portals render nothing on the server (ADR 002), matching upstream Base UI.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });

  // Single stable attachment created once per instance.
  // Reactive container changes are tracked inside a nested $effect so the node moves cleanly.
  const portalAttachment: Attachment<HTMLDivElement> = (node) => {
    ref = node;

    $effect(() => {
      const target: Node = container ?? ownerDocument(node).body;
      if (node.parentNode !== target) {
        target.appendChild(node);
      }
    });

    return () => {
      ref = null;
      node.remove();
    };
  };
</script>

{#if mounted}
  <div data-base-ui-portal="" {...restProps} {@attach portalAttachment}>
    {@render children?.()}
  </div>
{/if}
