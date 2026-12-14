<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import type { FieldDescriptionProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLParagraphElement | null | undefined>(),
    children,
    ...restProps
  }: FieldDescriptionProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const field = useFieldRootContext();
  const labelable = useLabelableContext();

  $effect.pre(() => {
    labelable.setMessageIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      labelable.setMessageIds((prev) => prev.filter((item) => item !== id));
    };
  });

  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="p"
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
