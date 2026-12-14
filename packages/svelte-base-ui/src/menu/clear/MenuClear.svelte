<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { useMenuFilterContext } from '../MenuContext.svelte.js';
  import type { MenuClearProps } from '../types.js';

  let {
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuClearProps = $props();

  const filterCtx = useMenuFilterContext();
  const hasQuery = $derived(filterCtx.query.length > 0);

  const button = createButton({
    disabled: () => !hasQuery,
    native: () => nativeButton,
  });

  function onclick(): void {
    filterCtx.setQuery('');
  }

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      'aria-label': 'Clear filter',
      hidden: !hasQuery ? true : undefined,
      onclick,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

{#if hasQuery}
  <Render
    defaultTagName="button"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={button.buttonAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
