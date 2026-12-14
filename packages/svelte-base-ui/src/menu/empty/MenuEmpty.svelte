<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import { assertMenuFilterPart } from '../filter/MenuFilterState.svelte.js';
  import type { MenuEmptyProps, MenuEmptyState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuEmptyProps = $props();

  const store = useMenuRootContext(true);
  const runtime = assertMenuFilterPart('Empty', store);

  // Items mounting in the same flush register before this effect settles; keep Empty out of SSR
  // markup and prevent a flash on initial open.
  let ready = $state(false);
  $effect(() => {
    ready = true;
  });

  const visible = $derived(ready && runtime.isEmpty);
  const componentState: MenuEmptyState = {};

  const renderProps = $derived([
    {
      role: 'status' as const,
      'aria-live': 'polite' as const,
      'aria-atomic': 'true' as const,
    },
    restProps,
  ]);
</script>

{#if visible}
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
{/if}
