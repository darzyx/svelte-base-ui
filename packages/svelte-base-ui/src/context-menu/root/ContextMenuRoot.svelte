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

  let anchor = $state.raw<VirtualElement | null>({
    getBoundingClientRect() {
      if (typeof DOMRect !== 'undefined' && typeof DOMRect.fromRect === 'function') {
        return DOMRect.fromRect({ width: 0, height: 0, x: 0, y: 0 });
      }
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: 0,
        height: 0,
        toJSON() {
          return {};
        },
      } as DOMRect;
    },
  });
  let initialCursorPoint = $state.raw<{ x: number; y: number } | null>(null);
  let backdropElement = $state.raw<HTMLElement | null>(null);
  let internalBackdropElement = $state.raw<HTMLElement | null>(null);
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
    get backdropElement() {
      return backdropElement;
    },
    setBackdropElement(el) {
      untrack(() => {
        backdropElement = el;
      });
    },
    get internalBackdropElement() {
      return internalBackdropElement;
    },
    setInternalBackdropElement(el) {
      untrack(() => {
        internalBackdropElement = el;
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
