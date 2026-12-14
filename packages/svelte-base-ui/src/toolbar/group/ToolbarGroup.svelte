<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useToolbarRootContext } from '../root/ToolbarRootContext.svelte.js';
  import { setToolbarGroupContext } from './ToolbarGroupContext.svelte.js';
  import type { ToolbarGroupProps, ToolbarGroupState } from '../types.js';

  let {
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ToolbarGroupProps = $props();

  const root = useToolbarRootContext();
  const disabled = $derived(root.disabled || disabledProp);

  setToolbarGroupContext({
    get disabled() {
      return disabled;
    },
  });

  const componentState = $derived<ToolbarGroupState>({
    disabled,
    orientation: root.orientation,
  });

  const renderProps = $derived([{ role: 'group' }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
