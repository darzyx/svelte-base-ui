<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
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
  const labelable = useLabelableContext();

  $effect.pre(() => {
    labelable.setLabelId(id);
    return () => {
      if (labelable.labelId === id) {
        labelable.setLabelId(undefined);
      }
    };
  });

  const internalProps = $derived([
    {
      id,
      for: nativeLabel ? (labelable.controlId ?? undefined) : undefined,
    },
  ]);
</script>

<Render
  defaultTagName={nativeLabel ? 'label' : 'div'}
  {render}
  state={field.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
