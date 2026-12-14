<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { activeElement, contains, getTarget } from '../../floating/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useMenuRootContext, useMenuSubmenuRootContext } from '../MenuContext.svelte.js';
  import {
    setMenuFilterGroupContext,
    useMenuFilterRuntime,
  } from '../filter/MenuFilterState.svelte.js';
  import { createMenuFilterKeyDown } from '../filter/getMenuFilterKeyAction.js';
  import { isMainOrientationKey, moveHighlightFrom } from '../filter/moveHighlightFrom.js';
  import { refocusOwner } from '../filter/refocusOwner.js';
  import type { MenuListProps } from '../types.js';

  let {
    id: idProp,
    'aria-label': ariaLabelProp,
    'aria-labelledby': ariaLabelledByProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuListProps = $props();

  const generatedId = $props.id();
  const store = useMenuRootContext(true);
  const runtime = useMenuFilterRuntime(true);
  const submenuContext = useMenuSubmenuRootContext();
  const direction = useDirection();

  const isFilterList = Boolean(runtime && store && store.virtualFocus && runtime.store === store);

  if (isFilterList) {
    // Nested submenu lists must not register their groups/items into an enclosing parent group.
    setMenuFilterGroupContext(null);
  }

  const id = $derived(
    typeof idProp === 'string' ? idProp : isFilterList ? runtime!.defaultListId : generatedId,
  );

  // Plain menu registers listId on MenuStore so Trigger aria-controls points to the list.
  // Filterable menu registers rendered id on MenuFilterRuntime so Input aria-controls points to the list.
  $effect.pre(() => {
    if (!store) return undefined;
    if (isFilterList) {
      runtime!.setRenderedListId(typeof idProp === 'string' ? idProp : undefined);
      return () => {
        runtime!.setRenderedListId(undefined);
      };
    }
    store.setListId(id || undefined);
    return () => {
      if (store.listId === id) {
        store.setListId(undefined);
      }
    };
  });

  const handleFilterKeyDown =
    isFilterList && store
      ? createMenuFilterKeyDown({
          store,
          getRtl: () => direction.current === 'rtl',
          getHasValue: () => runtime!.displayedValue !== '',
          submenuContext,
        })
      : undefined;

  function getNestedPopupTrigger(target: Element): HTMLElement | undefined {
    if (!store) return undefined;
    const root = target.getRootNode() as Document | ShadowRoot;
    return store.getItemElements().find((item) => {
      const popupId = item.getAttribute('aria-controls');
      return popupId != null && contains(root.getElementById(popupId), target);
    });
  }

  function onkeydown(event: KeyboardEvent): void {
    if (!isFilterList || !store || !runtime) return;
    const owner = store.virtualFocusElement;
    const target = getTarget(event) as Element | null;
    const ownerFocused = owner != null && activeElement(ownerDocument(owner)) === owner;
    const fromNestedPopup = target != null && !contains(event.currentTarget as Element, target);

    if (owner == null || ownerFocused || fromNestedPopup) {
      if (
        event.which !== 229 &&
        !event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        isMainOrientationKey(event.key, store.orientation)
      ) {
        event.stopPropagation();
        const trigger =
          fromNestedPopup && ownerFocused && target ? getNestedPopupTrigger(target) : undefined;
        if (trigger) {
          moveHighlightFrom(store, trigger, event, {
            orientation: store.orientation,
            rtl: direction.current === 'rtl',
            loopFocus: store.loopFocus,
            allowEscape: store.allowEscape,
          });
        }
      }
      return;
    }

    if (event.defaultPrevented) {
      return;
    }

    // Real focus landed inside the list (scrollbar press or screen reader); hand focus back to input.
    refocusOwner(owner);
    handleFilterKeyDown?.(event);
  }

  function onfocus(event: FocusEvent): void {
    if (!isFilterList || !store) return;
    const owner = store.virtualFocusElement;
    if (
      owner &&
      event.relatedTarget === owner &&
      getTarget(event) === event.currentTarget
    ) {
      refocusOwner(owner);
    }
  }

  function onpointermove(): void {
    if (isFilterList && runtime) {
      runtime.setKeyboardModality(false);
    }
  }

  function onpointerdown(): void {
    if (isFilterList && runtime) {
      runtime.setKeyboardModality(false);
    }
  }

  let renderHasAriaLabel = $state(false);

  const listAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      renderHasAriaLabel = ariaLabelProp == null && node.hasAttribute('aria-label');
      if (isFilterList) {
        // Respect explicit id (including empty id="") from a custom render element
        if (node.hasAttribute('id')) {
          runtime!.setRenderedListId(node.id);
        }
      } else {
        store?.setListElement(node);
      }
    });
    return () => {
      untrack(() => {
        renderHasAriaLabel = false;
        if (!isFilterList && store?.listElement === node) {
          store.setListElement(null);
        }
      });
    };
  };

  const ariaLabelledBy = $derived.by(() => {
    if (ariaLabelledByProp != null) {
      return ariaLabelledByProp;
    }
    if (ariaLabelProp || renderHasAriaLabel || !store) {
      return undefined;
    }
    const activeTrigger = store.activeTriggerElement;
    if (activeTrigger) {
      return isHTMLElement(activeTrigger) ? activeTrigger.id || undefined : activeTrigger.id || undefined;
    }
    return store.activeTriggerId ?? undefined;
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      id: id || undefined,
      role: 'menu' as const,
      tabindex: -1,
      'aria-label': ariaLabelProp,
      'aria-labelledby': ariaLabelledBy,
      'aria-orientation': store?.orientation === 'horizontal' ? ('horizontal' as const) : undefined,
      ...(isFilterList
        ? {
            onkeydown,
            onfocus,
            onpointermove,
            onpointerdown,
          }
        : {}),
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
  attachment={listAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
