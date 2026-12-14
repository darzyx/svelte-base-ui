<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../use-render/index.js';
  import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
  import { REASONS } from '../internals/reasons.js';
  import {
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    FloatingTreeStore,
  } from '../floating/index.js';
  import {
    setMenubarContext,
    type MenubarRootMenuEntry,
    type MenubarTriggerEntry,
  } from './MenubarContext.svelte.js';
  import type { MenubarProps, MenubarState } from './types.js';
  import type { MenuRootChangeEventReason } from '../menu/types.js';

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

  const generatedId = $props.id();
  const floatingTree = new FloatingTreeStore();
  const nodeId = createFloatingNodeId(`${generatedId}-node`, floatingTree);

  let activeTriggerId = $state<string | null>(null);
  let rovingTriggerId = $state<string | null>(null);
  let hasSubmenuOpenState = $state(false);
  let menubarElement = $state.raw<HTMLElement | null>(null);
  let triggers = $state.raw<MenubarTriggerEntry[]>([]);
  let rootMenus = $state.raw<MenubarRootMenuEntry[]>([]);

  function getSortedTriggers(): MenubarTriggerEntry[] {
    return [...triggers].sort((a, b) => {
      const elA = a.getElement();
      const elB = b.getElement();
      if (!elA || !elB || elA === elB) return 0;
      const pos = elA.compareDocumentPosition(elB);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  function registerTrigger(entry: MenubarTriggerEntry): () => void {
    untrack(() => {
      triggers = [...triggers, entry];
    });
    return () => {
      untrack(() => {
        triggers = triggers.filter((t) => t !== entry);
        if (activeTriggerId === entry.id) {
          activeTriggerId = null;
        }
        if (rovingTriggerId === entry.id) {
          rovingTriggerId = null;
        }
      });
    };
  }

  function registerRootMenu(entry: MenubarRootMenuEntry): () => void {
    untrack(() => {
      rootMenus = [...rootMenus, entry];
    });
    return () => {
      untrack(() => {
        rootMenus = rootMenus.filter((m) => m !== entry);
      });
    };
  }

  function notifyTriggerOpenChange(
    triggerId: string,
    open: boolean,
    reason: MenuRootChangeEventReason | null,
  ): void {
    untrack(() => {
      if (open) {
        const currentEntry = triggers.find((t) => t.id === triggerId);
        const currentStore = currentEntry?.getStore();
        for (const other of triggers) {
          if (other.id !== triggerId && other.isOpen() && other.getStore() !== currentStore) {
            other.closeFromMenubar(REASONS.siblingOpen);
          }
        }
        activeTriggerId = triggerId;
        rovingTriggerId = triggerId;
        hasSubmenuOpenState = true;
      } else {
        if (activeTriggerId === triggerId) {
          activeTriggerId = null;
        }
        const anyOpen = triggers.some((t) => t.isOpen()) || rootMenus.some((m) => m.isOpen());
        if (
          !anyOpen &&
          reason !== REASONS.siblingOpen &&
          reason !== REASONS.listNavigation
        ) {
          hasSubmenuOpenState = false;
        }
      }
    });
  }

  function focusAdjacentTrigger(
    currentTriggerId: string | null,
    delta: 1 | -1 | 'first' | 'last',
    openTarget: boolean,
    event?: Event,
  ): void {
    const sorted = getSortedTriggers();
    const enabledTriggers = sorted.filter((t) => !t.isDisabled());
    if (enabledTriggers.length === 0) return;

    const effectiveCurrentId = currentTriggerId ?? activeTriggerId ?? rovingTriggerId;
    const current = sorted.find((t) => t.id === effectiveCurrentId);
    const idx = enabledTriggers.findIndex((t) => t.id === effectiveCurrentId);

    let nextIdx: number;
    if (delta === 'first') {
      nextIdx = 0;
    } else if (delta === 'last') {
      nextIdx = enabledTriggers.length - 1;
    } else if (idx === -1) {
      nextIdx = delta > 0 ? 0 : enabledTriggers.length - 1;
    } else {
      nextIdx = idx + delta;
      if (loopFocus) {
        nextIdx = (nextIdx + enabledTriggers.length) % enabledTriggers.length;
      } else {
        nextIdx = Math.max(0, Math.min(enabledTriggers.length - 1, nextIdx));
      }
    }

    const target = enabledTriggers[nextIdx];
    if (!target || target.id === effectiveCurrentId) return;

    const currentStore = current?.getStore();
    const targetStore = target.getStore();

    if (current && current.isOpen() && currentStore !== targetStore) {
      current.closeFromMenubar(REASONS.siblingOpen, event);
    }

    untrack(() => {
      rovingTriggerId = target.id;
    });

    if (openTarget) {
      untrack(() => {
        hasSubmenuOpenState = true;
        activeTriggerId = target.id;
      });
      target.getElement()?.focus();
      target.openFromMenubar(REASONS.listNavigation, event);
    } else {
      target.getElement()?.focus();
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

  const hasSubmenuOpen = $derived(
    hasSubmenuOpenState ||
      triggers.some((t) => t.isOpen()) ||
      rootMenus.some((m) => m.isOpen()),
  );

  // Sync hasSubmenuOpenState back to false once all triggers and rootMenus are closed
  $effect(() => {
    const anyOpen = triggers.some((t) => t.isOpen()) || rootMenus.some((m) => m.isOpen());
    if (!anyOpen && hasSubmenuOpenState) {
      queueMicrotask(() => {
        if (!triggers.some((t) => t.isOpen()) && !rootMenus.some((m) => m.isOpen())) {
          hasSubmenuOpenState = false;
        }
      });
    }
  });

  const effectiveRovingTriggerId = $derived.by(() => {
    const sorted = getSortedTriggers();
    if (rovingTriggerId !== null) {
      const match = sorted.find((t) => t.id === rovingTriggerId && !t.isDisabled());
      if (match) return match.id;
    }
    return sorted.find((t) => !t.isDisabled())?.id ?? null;
  });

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
    get activeTriggerId() {
      return activeTriggerId;
    },
    get menubarElement() {
      return menubarElement;
    },
    registerTrigger,
    registerRootMenu,
    notifyTriggerOpenChange,
    setFocusedTriggerId(id) {
      untrack(() => {
        rovingTriggerId = id;
      });
    },
    isRovingActive(id) {
      if (effectiveRovingTriggerId === null) {
        return triggers.length === 0;
      }
      return effectiveRovingTriggerId === id;
    },
    focusAdjacentTrigger,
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

<FloatingTree externalTree={floatingTree}>
  <FloatingNode id={nodeId}>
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
  </FloatingNode>
</FloatingTree>
