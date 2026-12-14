<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { useFieldItemContext } from '../item/FieldItemContext.svelte.js';
  import type { FieldLabelProps } from '../types.js';

  let {
    id: idProp,
    nativeLabel = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: FieldLabelProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const field = useFieldRootContext();
  const fieldItem = useFieldItemContext();

  const componentState = $derived({
    ...field.state,
    disabled: field.disabled || fieldItem.disabled,
  });

  const label = createLabel({
    id: () => id,
    native: () => nativeLabel,
  });

  const renderProps = $derived([label.props, restProps]);
</script>

<Render
  defaultTagName={nativeLabel ? 'label' : 'div'}
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
