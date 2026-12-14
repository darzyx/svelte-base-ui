<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectLabelProps = $props();

  const generatedId = $props.id();
  const store = useSelectRootContext();
  const fieldCtx = useFieldRootContext();
  const id = $derived(idProp ?? generatedId);

  const label = createLabel({
    id: () => id,
    native: () => false,
    setLabelId: (nextId) => store.setLabelId(nextId),
    focusControl() {
      if (!store.disabled) {
        store.triggerElement?.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
      }
    },
  });

  const renderProps = $derived([label.props, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={fieldCtx.state}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
