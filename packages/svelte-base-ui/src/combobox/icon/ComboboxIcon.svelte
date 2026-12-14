<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxIconProps, ComboboxIconState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxIconProps = $props();

  const store = useComboboxRootContext();
  const componentState = $derived<ComboboxIconState>({ open: store.open });
  const renderProps = $derived([{ 'aria-hidden': 'true' as const }, restProps]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {#if children}
    {@render children()}
  {:else}
    ▼
  {/if}
</Render>
