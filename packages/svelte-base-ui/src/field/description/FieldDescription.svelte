<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { useFieldItemContext } from '../item/FieldItemContext.svelte.js';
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
  const id = $derived(
    resolveRenderedId({ id: idProp ?? undefined, render }, generatedId) || undefined,
  );
  const field = useFieldRootContext();
  const fieldItem = useFieldItemContext();
  const labelable = useLabelableContext();

  const componentState = $derived({
    ...field.state,
    disabled: field.disabled || fieldItem.disabled,
  });

  $effect.pre(() => {
    if (!id) {
      return undefined;
    }
    labelable.setMessageIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      labelable.setMessageIds((prev) => prev.filter((item) => item !== id));
    };
  });

  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="p"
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
