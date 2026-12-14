<script lang="ts">
  import { createLabelableProvider } from '../../internals/labelable-provider/index.js';
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { setFieldItemContext } from './FieldItemContext.svelte.js';
  import type { FieldItemProps, FieldItemState } from '../types.js';

  let {
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldItemProps = $props();

  const defaultControlId = $props.id();
  createLabelableProvider({ defaultId: defaultControlId });

  const field = useFieldRootContext();
  const disabled = $derived(field.disabled || disabledProp);

  setFieldItemContext({
    get disabled() {
      return disabled;
    },
  });

  const componentState = $derived<FieldItemState>({
    ...field.state,
    disabled,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
