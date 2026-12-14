<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import type { ToastDescriptionProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastDescriptionProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useToastRootContext();

  $effect.pre(() => {
    root.setDescriptionId(id);
    return () => {
      if (root.descriptionId === id) {
        root.setDescriptionId(undefined);
      }
    };
  });

  const componentState = $derived({ type: root.toast.type });
  const hasContent = $derived(Boolean(children || root.toast.description));
</script>

<Render
  defaultTagName="p"
  enabled={hasContent}
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ id }, restProps]}
>
  {#if children}
    {@render children()}
  {:else}
    {root.toast.description}
  {/if}
</Render>
