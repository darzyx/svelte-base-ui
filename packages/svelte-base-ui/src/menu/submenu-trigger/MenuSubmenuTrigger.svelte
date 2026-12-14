<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    CLICK_TRIGGER_IDENTIFIER,
    createClick,
    createHoverReferenceInteraction,
    safePolygon,
  } from '../../floating/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import {
    useMenuParentContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuSubmenuTriggerProps, MenuSubmenuTriggerState } from '../types.js';

  const submenuTriggerMapping: StateAttributesMapping<MenuSubmenuTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
    highlighted(value) {
      return value ? { 'data-highlighted': '' } : null;
    },
  };

  let {
    id: idProp,
    label,
    disabled: disabledProp = false,
    nativeButton: _nativeButton = false,
    openOnHover = true,
    delay = 100,
    closeDelay = 0,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuSubmenuTriggerProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const submenuStore = useMenuRootContext();
  const parentStore = useMenuParentContext();
  const direction = useDirection();

  let triggerEl = $state.raw<HTMLElement | null>(null);
  const disabled = $derived(disabledProp || submenuStore.disabled);
  const highlighted = $derived(parentStore?.isHighlighted(triggerEl) ?? false);

  // Register as trigger for the submenu
  $effect.pre(() => {
    const el = triggerEl;
    if (!el) return undefined;
    return submenuStore.registerTrigger(id, el, undefined);
  });

  // Register as a menu item in the parent menu
  $effect.pre(() => {
    const el = triggerEl;
    if (!el || !parentStore) return undefined;
    return parentStore.registerItem({
      element: el,
      getLabel: () => label ?? el.textContent?.trim() ?? '',
      isDisabled: () => disabled,
      isSubmenuTrigger: true,
      openSubmenu: () => {
        if (!submenuStore.open && !disabled) {
          submenuStore.setOpen(
            true,
            createChangeEventDetails(REASONS.listNavigation, undefined, el),
          );
        }
      },
    });
  });

  $effect.pre(() => {
    submenuStore.setOpenOnHover(openOnHover);
    submenuStore.setCloseDelay(closeDelay);
  });

  const click = createClick(() => submenuStore.floatingRootContext, {
    enabled: () => !disabled,
    toggle: () => false,
  });

  const hoverRef = createHoverReferenceInteraction(() => submenuStore.floatingRootContext, {
    enabled: () => !disabled && openOnHover,
    mouseOnly: () => true,
    move: () => false,
    handleClose: () => safePolygon({ blockPointerEvents: true }),
    delay: () => ({ open: delay, close: closeDelay }),
    getTriggerElement: () => triggerEl,
    isActiveTrigger: () => true,
  });

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    const isRtl = direction.current === 'rtl';
    const openKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === openKey || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      submenuStore.setOpen(
        true,
        createChangeEventDetails(REASONS.listNavigation, event, triggerEl ?? undefined),
      );
      queueMicrotask(() => {
        submenuStore.moveHighlight('first', true);
      });
    }
  }

  function onpointermove(): void {
    if (!disabled && parentStore?.highlightItemOnHover && triggerEl) {
      if (parentStore.highlightedElement !== triggerEl) {
        parentStore.setHighlightedElement(triggerEl, true);
      }
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerEl = node;
    });
    return () => {
      untrack(() => {
        if (triggerEl === node) triggerEl = null;
      });
    };
  };

  const componentState = $derived<MenuSubmenuTriggerState>({
    open: submenuStore.open,
    disabled,
    highlighted,
  });

  const renderProps = $derived([
    click().reference,
    hoverRef(),
    submenuStore.triggerInteractionProps,
    {
      id,
      role: 'menuitem',
      tabindex: disabled ? -1 : highlighted ? 0 : -1,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': submenuStore.open,
      'aria-controls': submenuStore.open ? submenuStore.floatingId : undefined,
      'aria-disabled': disabled ? 'true' : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
      onkeydown,
      onpointermove,
      onmousemove: onpointermove,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={submenuTriggerMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
