<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { FieldsetRootProps, FieldsetRootState } from '../types.js';
  import {
    setFieldsetRootContext,
    useFieldsetRootContext,
  } from './FieldsetRootContext.svelte.js';

  let {
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLFieldSetElement | null | undefined>(),
    children,
    ...restProps
  }: FieldsetRootProps = $props();

  const parent = useFieldsetRootContext(true);
  const disabled = $derived(Boolean(parent?.disabled) || disabledProp);
  let legendId = $state<string | undefined>(undefined);

  setFieldsetRootContext({
    get legendId() {
      return legendId;
    },
    setLegendId(id) {
      legendId = id;
    },
    get disabled() {
      return disabled;
    },
  });

  const componentState = $derived<FieldsetRootState>({ disabled });
  const internalProps = $derived([
    {
      'aria-labelledby': legendId,
      disabled,
    },
  ]);
</script>

<Render
  defaultTagName="fieldset"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
