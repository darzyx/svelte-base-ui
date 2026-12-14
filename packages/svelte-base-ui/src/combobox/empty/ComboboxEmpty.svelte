<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxEmptyProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxEmptyProps = $props();

  const store = useComboboxRootContext();
  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

{#if store.isEmpty}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
