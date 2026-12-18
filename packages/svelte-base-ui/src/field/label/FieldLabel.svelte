<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { isDev } from '../../utils/env.js';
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
  const id = $derived(
    resolveRenderedId({ id: idProp ?? undefined, render }, generatedId) || undefined,
  );
  const field = useFieldRootContext();
  const fieldItem = useFieldItemContext();

  let labelEl = $state.raw<HTMLElement | null>(null);

  const componentState = $derived({
    ...field.state,
    disabled: field.disabled || fieldItem.disabled,
  });

  const label = createLabel({
    id: () => id,
    native: () => nativeLabel,
  });

  $effect(() => {
    if (!isDev() || !labelEl) {
      return;
    }

    const isLabelTag = labelEl.tagName === 'LABEL';

    if (nativeLabel) {
      if (!isLabelTag) {
        console.error(
          'Base UI: <Field.Label> expected a <label> element because the `nativeLabel` prop is true. ' +
            'Rendering a non-<label> disables native label association, so `htmlFor` will not ' +
            'work. Use a real <label> in the `render` prop, or set `nativeLabel` to `false`.',
        );
      }
    } else if (isLabelTag) {
      console.error(
        'Base UI: <Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. ' +
          'Rendering a <label> assumes native label behavior while Base UI treats it as ' +
          'non-native, which can cause unexpected pointer behavior. Use a non-<label> in the ' +
          '`render` prop, or set `nativeLabel` to `true`.',
      );
    }
  });

  const renderProps = $derived([label.props, restProps]);
</script>

<Render
  defaultTagName="label"
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    labelEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
