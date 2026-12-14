<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    setComboboxChipContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxChipProps } from '../types.js';

  let {
    value,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxChipProps = $props();

  const store = useComboboxRootContext();

  setComboboxChipContext({
    get value() {
      return value;
    },
    remove(event?: Event) {
      store.removeChipValue(value, event);
    },
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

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
