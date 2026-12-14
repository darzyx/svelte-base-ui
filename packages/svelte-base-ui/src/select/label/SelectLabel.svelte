<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { getDefaultLabelId } from '../utils.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectLabelProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectLabelProps = $props();

  const store = useSelectRootContext();
  const fieldCtx = useFieldRootContext();

  const generatedId = $props.id();
  const defaultLabelId = $derived(getDefaultLabelId(store.triggerId) ?? `${generatedId}-label`);

  const label = createLabel({
    id: () => defaultLabelId,
    fallbackControlId: () => store.triggerElement?.id ?? store.triggerId,
    native: () => false,
    setLabelId: (nextId) => {
      const current = defaultLabelId;
      if (nextId === undefined) {
        store.setLabelId((prev) => (prev === current ? undefined : prev));
      } else {
        store.setLabelId(nextId);
      }
    },
    focusControl() {
      if (!store.disabled) {
        store.triggerElement?.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
      }
    },
  });

  const restWithoutId = $derived.by(() => {
    const copy = { ...restProps } as Record<string, any>;
    delete copy.id;
    return copy;
  });

  const renderProps = $derived([label.props, restWithoutId]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={fieldCtx.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
