<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useNavigationMenuRootContext } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuViewportProps, NavigationMenuViewportState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuViewportProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useNavigationMenuRootContext();

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      root.setViewportElement(node);
    });
    return () => {
      untrack(() => {
        if (root.viewportElement === node) {
          root.setViewportElement(null);
        }
      });
    };
  };

  const viewportStateMapping = {
    activationDirection(value: unknown) {
      return value ? { 'data-activation-direction': String(value) } : null;
    },
  };

  const componentState = $derived<NavigationMenuViewportState>({
    activationDirection: root.activationDirection,
  });

  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={viewportStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={viewportAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
