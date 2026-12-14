<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectIconProps, SelectIconState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectIconProps = $props();

  const store = useSelectRootContext();

  const componentState = $derived<SelectIconState>({
    open: store.open,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
    },
    restProps,
  ]);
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
