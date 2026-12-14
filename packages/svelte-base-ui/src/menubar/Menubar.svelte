<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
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
  let rovingMenuId = $state<string | null>(null);
  let menubarElement = $state.raw<HTMLElement | null>(null);
  const menus: MenubarMenuEntry[] = [];

  function registerMenu(entry: MenubarMenuEntry): () => void {
    menus.push(entry);
    untrack(() => {
      if (rovingMenuId === null && !entry.isDisabled()) {
        rovingMenuId = entry.id;
      }
    });
    return () => {
      const idx = menus.indexOf(entry);
      if (idx !== -1) menus.splice(idx, 1);
      untrack(() => {
        if (activeMenuId === entry.id) {
          activeMenuId = null;
        }
        if (rovingMenuId === entry.id) {
          rovingMenuId = menus.find((m) => !m.isDisabled())?.id ?? null;
        }
      });
    };
  }

  function focusAdjacentMenu(
    currentId: string,
    delta: 1 | -1 | 'first' | 'last',
    openTarget: boolean,
  ): void {
    const enabledMenus = menus.filter((m) => !m.isDisabled());
    if (enabledMenus.length === 0) return;

    const current = menus.find((m) => m.id === currentId);
    const idx = enabledMenus.findIndex((m) => m.id === currentId);

    let nextIdx: number;
    if (delta === 'first') {
      nextIdx = 0;
    } else if (delta === 'last') {
      nextIdx = enabledMenus.length - 1;
    } else if (idx === -1) {
      nextIdx = delta > 0 ? 0 : enabledMenus.length - 1;
    } else {
      nextIdx = idx + delta;
      if (loopFocus) {
        nextIdx = (nextIdx + enabledMenus.length) % enabledMenus.length;
      } else {
        nextIdx = Math.max(0, Math.min(enabledMenus.length - 1, nextIdx));
      }
    }

    const target = enabledMenus[nextIdx];
    if (!target || target.id === currentId) return;
    if (current?.isOpen()) {
      current.setOpen(false);
    }
    untrack(() => {
      rovingMenuId = target.id;
    });
    target.getTrigger()?.focus();
    if (openTarget) {
      target.setOpen(true);
    }
  }

  const menubarAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      menubarElement = node;
    });
    return () => {
      untrack(() => {
        if (menubarElement === node) {
          menubarElement = null;
        }
      });
    };
  };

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
    get menubarElement() {
      return menubarElement;
    },
    setActiveMenuId(id) {
      untrack(() => {
        if (id !== null && activeMenuId !== null && activeMenuId !== id) {
          const prev = menus.find((m) => m.id === activeMenuId);
          prev?.setOpen(false);
        }
        activeMenuId = id;
        if (id !== null) {
          rovingMenuId = id;
        }
      });
    },
    setFocusedMenuId(id) {
      untrack(() => {
        rovingMenuId = id;
      });
    },
    isRovingActive(id) {
      if (rovingMenuId === null) {
        const firstEnabled = menus.find((m) => !m.isDisabled());
        return firstEnabled ? firstEnabled.id === id : menus.length === 0;
      }
      return rovingMenuId === id;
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
  attachment={menubarAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
