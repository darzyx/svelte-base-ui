<script lang="ts">
  import { untrack } from 'svelte';
  import type { VirtualElement } from '@floating-ui/dom';
  import MenuRoot from '../../menu/root/MenuRoot.svelte';
  import { setMenuRootContext } from '../../menu/MenuContext.svelte.js';
  import { setContextMenuRootContext } from '../ContextMenuContext.svelte.js';
  import type { ContextMenuRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    modal = true,
    disabled = false,
    orientation = 'vertical',
    loopFocus = true,
    highlightItemOnHover = true,
    closeParentOnEsc = false,
    children,
  }: ContextMenuRootProps = $props();

  let anchor = $state.raw<VirtualElement | null>(null);
  let initialCursorPoint = $state.raw<{ x: number; y: number } | null>(null);
  let menuRootRef: { close: () => void; unmount: () => void } | undefined;

  // Reset any outer menu context so ContextMenu and nested standalone Menu.Roots never become submenus
  setMenuRootContext(null);

  setContextMenuRootContext({
    get anchor() {
      return anchor;
    },
    setAnchor(el) {
      untrack(() => {
        anchor = el;
      });
    },
    get initialCursorPoint() {
      return initialCursorPoint;
    },
    setInitialCursorPoint(pt) {
      untrack(() => {
        initialCursorPoint = pt;
      });
    },
  });

  export function close(): void {
    menuRootRef?.close();
  }

  export function unmount(): void {
    menuRootRef?.unmount();
  }
</script>

<MenuRoot
  bind:this={menuRootRef}
  bind:open
  {defaultOpen}
  {onOpenChange}
  {onOpenChangeComplete}
  {modal}
  {disabled}
  {orientation}
  {loopFocus}
  {highlightItemOnHover}
  {closeParentOnEsc}
  isContextMenu={true}
>
  {@render children?.()}
</MenuRoot>
