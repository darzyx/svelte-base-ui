<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useNavigationMenuRootContext } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuListProps, NavigationMenuListState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuListProps = $props();

  const root = useNavigationMenuRootContext();
  const direction = useDirection();

  function onkeydown(event: KeyboardEvent): void {
    const listEl = event.currentTarget as HTMLElement | null;
    if (!listEl) return;

    const isRtl = direction.current === 'rtl';
    const isHorizontal = root.orientation === 'horizontal';
    const nextKey = isHorizontal ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const prevKey = isHorizontal ? (isRtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';

    if (
      event.key !== nextKey &&
      event.key !== prevKey &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return;
    }

    const focusables = Array.from(
      listEl.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]'),
    );
    if (focusables.length === 0) return;

    const currentIdx = focusables.indexOf(document.activeElement as HTMLElement);
    if (currentIdx === -1) return;

    event.preventDefault();
    let nextIdx = currentIdx;
    if (event.key === nextKey) nextIdx = (currentIdx + 1) % focusables.length;
    else if (event.key === prevKey) nextIdx = (currentIdx - 1 + focusables.length) % focusables.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = focusables.length - 1;

    focusables[nextIdx]?.focus();
  }

  const componentState = $derived<NavigationMenuListState>({
    open: root.open,
  });

  const renderProps = $derived([
    {
      onkeydown,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="ul"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
