<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../use-render/index.js';
  import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
  import { setMenubarContext, type MenubarMenuEntry } from './MenubarContext.svelte.js';
  import type { MenubarProps, MenubarState } from './types.js';

  const menubarMapping: StateAttributesMapping<MenubarState> = {
    orientation(value) {
      return { 'data-orientation': value };
    },
    modal(value) {
      return value ? { 'data-modal': '' } : null;
    },
    hasSubmenuOpen(value) {
      return value ? { 'data-has-submenu-open': '' } : null;
    },
  };

  let {
    modal = true,
    disabled = false,
    orientation = 'horizontal',
    loopFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenubarProps = $props();

  let activeMenuId = $state<string | null>(null);
  const menus: MenubarMenuEntry[] = [];

  function registerMenu(entry: MenubarMenuEntry): () => void {
    menus.push(entry);
    return () => {
      const idx = menus.indexOf(entry);
      if (idx !== -1) menus.splice(idx, 1);
      if (activeMenuId === entry.id) {
        untrack(() => {
          activeMenuId = null;
        });
      }
    };
  }

  function focusAdjacentMenu(currentId: string, delta: 1 | -1, openTarget: boolean): void {
    if (menus.length === 0) return;
    const idx = menus.findIndex((m) => m.id === currentId);
    if (idx === -1) return;
    let nextIdx = idx + delta;
    if (loopFocus) {
      nextIdx = (nextIdx + menus.length) % menus.length;
    } else {
      nextIdx = Math.max(0, Math.min(menus.length - 1, nextIdx));
    }
    if (nextIdx === idx) return;
    const current = menus[idx]!;
    const target = menus[nextIdx]!;
    if (current.isOpen()) {
      current.setOpen(false);
    }
    target.getTrigger()?.focus();
    if (openTarget) {
      target.setOpen(true);
    }
  }

  const hasSubmenuOpen = $derived(activeMenuId !== null);

  setMenubarContext({
    get modal() {
      return modal;
    },
    get disabled() {
      return disabled;
    },
    get orientation() {
      return orientation;
    },
    get loopFocus() {
      return loopFocus;
    },
    get hasSubmenuOpen() {
      return hasSubmenuOpen;
    },
    get activeMenuId() {
      return activeMenuId;
    },
    setActiveMenuId(id) {
      untrack(() => {
        if (id !== null && activeMenuId !== null && activeMenuId !== id) {
          const prev = menus.find((m) => m.id === activeMenuId);
          prev?.setOpen(false);
        }
        activeMenuId = id;
      });
    },
    registerMenu,
    focusAdjacentMenu,
  });

  const componentState = $derived<MenubarState>({
    orientation,
    modal,
    hasSubmenuOpen,
  });

  const renderProps = $derived([
    {
      role: 'menubar',
      'aria-orientation': orientation,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={menubarMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
