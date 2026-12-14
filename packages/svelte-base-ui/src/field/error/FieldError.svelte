<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import type { FieldErrorProps } from '../types.js';

  let {
    id: idProp,
    match,
    forceShow = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldErrorProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const field = useFieldRootContext();
  const labelable = useLabelableContext();

  const rendered = $derived.by(() => {
    if (forceShow) {
      return true;
    }
    if (match === true) {
      return true;
    }
    if (match === false) {
      return false;
    }
    if (typeof match === 'string') {
      return Boolean(field.validityData.state[match]);
    }
    return field.valid === false;
  });

  $effect.pre(() => {
    if (!rendered) {
      return undefined;
    }
    labelable.setMessageIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      labelable.setMessageIds((prev) => prev.filter((item) => item !== id));
    };
  });

  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="div"
  enabled={rendered}
  {render}
  state={field.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {#if children}
    {@render children()}
  {:else if field.validityData.error}
    {field.validityData.error}
  {/if}
</Render>
