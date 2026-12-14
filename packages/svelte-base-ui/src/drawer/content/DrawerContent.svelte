<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import type { DrawerContentProps } from '../types.js';
  import { DRAWER_CONTENT_ATTRIBUTE } from '../utils/constants.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerContentProps = $props();

  useDialogRootContext();

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      [DRAWER_CONTENT_ATTRIBUTE]: '',
    },
    restProps,
  ]);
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
