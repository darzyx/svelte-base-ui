<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createHoverFloatingInteraction,
    createTypeahead,
    FloatingFocusManager,
  } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useMenuPositionerContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuPopupProps, MenuPopupState } from '../types.js';

  let {
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuPopupProps = $props();

  const store = useMenuRootContext();
  const positioner = useMenuPositionerContext();
  const direction = useDirection();
  const menubar = useMenubarContext(true);

  let popupElement = $state.raw<HTMLElement | null>(null);
  let beforeContentGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    store.context.beforeContentFocusGuardEl = beforeContentGuardEl;
  });

  // Apply keyboard-requested initial item highlight once MenuPopup and items have mounted
  $effect(() => {
    if (store.open && popupElement) {
      untrack(() => {
        const target = store.consumeOpenHighlightTarget();
        if (target) {
          store.moveHighlight(target, true);
        }
      });
    }
  });

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.context.onOpenChangeComplete?.(true);
      }
    },
  });

  createHoverFloatingInteraction(store.floatingRootContext, {
    enabled: () => (store.openOnHover || store.nested) && !store.disabled,
    closeDelay: () => store.closeDelay,
  });

  let isTyping = false;

  const typeahead = createTypeahead(store.floatingRootContext, {
    enabled: () => store.open && !store.disabled,
    listRef: () => store.getItemLabels(),
    activeIndex: () => store.getActiveIndex(),
    onTypingChange(typing) {
      isTyping = typing;
    },
    onMatch(index) {
      store.highlightIndex(index, true);
    },
  });

  function onkeydown(event: KeyboardEvent): void {
    if (store.disabled) return;
    const isRtl = direction.current === 'rtl';
    const isVertical = store.orientation === 'vertical';
    const nextItemKey = isVertical ? 'ArrowDown' : isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevItemKey = isVertical ? 'ArrowUp' : isRtl ? 'ArrowRight' : 'ArrowLeft';
    const closeSubmenuKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === nextItemKey) {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(1, true);
      return;
    }
    if (event.key === prevItemKey) {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(-1, true);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight('first', true);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight('last', true);
      return;
    }
    if (
      (event.key === 'Enter' || (event.key === ' ' && !isTyping)) &&
      event.target === popupElement &&
      store.highlightedElement
    ) {
      event.preventDefault();
      event.stopPropagation();
      store.highlightedElement.click();
      return;
    }
    if (store.nested && event.key === closeSubmenuKey) {
      event.preventDefault();
      event.stopPropagation();
      store.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));
      if (isHTMLElement(store.activeTriggerElement)) {
        store.activeTriggerElement.focus();
      }
      return;
    }
    if (!store.nested && menubar) {
      const nextMenuKey = menubar.orientation === 'horizontal' ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      const prevMenuKey = menubar.orientation === 'horizontal' ? (isRtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      if (event.key === nextMenuKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, 1, true);
      } else if (event.key === prevMenuKey) {
        event.preventDefault();
        menubar.focusAdjacentMenu(store.floatingId, -1, true);
      }
    }
  }

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      store.setPopupElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          store.setPopupElement(null);
        }
      });
    };
  };

  $effect.pre(() => {
    const customId = typeof restProps.id === 'string' ? restProps.id : undefined;
    store.setPopupId(customId);
    return () => {
      store.setPopupId(undefined);
    };
  });

  const componentState = $derived<MenuPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
    nested: store.nested,
    instant: store.instantType,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    typeahead().floating,
    {
      id: store.floatingId,
      role: 'menu',
      'aria-labelledby': restProps['aria-label'] ? undefined : (store.activeTriggerId ?? undefined),
      'aria-orientation': store.orientation !== 'vertical' ? store.orientation : undefined,
      ...FOCUSABLE_POPUP_PROPS,
      onkeydown,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={store.isContextMenu}
  disabled={!store.mounted || (store.nested && store.openChangeReason === REASONS.triggerHover)}
  initialFocus={() => store.highlightedElement ?? popupElement}
  returnFocus={finalFocus}
  restoreFocus="popup"
  getInsideElements={() => [store.context.beforeTriggerFocusGuardEl]}
  previousFocusableElement={isHTMLElement(store.activeTriggerElement)
    ? store.activeTriggerElement
    : undefined}
  nextFocusableElement={() => store.context.triggerFocusTargetEl}
  bind:beforeContentFocusGuardRef={beforeContentGuardEl}
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupTransitionStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</FloatingFocusManager>
