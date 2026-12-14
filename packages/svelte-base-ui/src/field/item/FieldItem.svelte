<script lang="ts">
  import { LabelableProvider } from '../../internals/labelable-provider/index.js';
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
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

  const field = useFieldRootContext();
  const componentState = $derived<FieldItemState>({
    ...field.state,
    disabled: field.disabled || disabledProp,
  });
</script>

<LabelableProvider>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={fieldValidityMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    externalProps={restProps}
  >
    {@render children?.()}
  </Render>
</LabelableProvider>
