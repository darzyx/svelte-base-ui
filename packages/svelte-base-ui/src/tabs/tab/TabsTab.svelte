<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import {
    ACTIVE_COMPOSITE_ITEM,
    createCompositeItem,
    useCompositeRootContext,
  } from '../../internals/composite/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { activeElement, contains } from '../../utils/shadowDom.js';
  import { tabsStateAttributesMapping } from '../root/stateAttributesMapping.js';
  import { useTabsRootContext } from '../root/TabsRootContext.svelte.js';
  import { useTabsListContext } from '../list/TabsListContext.svelte.js';
  import type { TabsTabMetadata, TabsTabProps, TabsTabState } from '../types.js';

  let {
    disabled = false,
    value,
    id: idProp,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: TabsTabProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const root = useTabsRootContext();
  const list = useTabsListContext();
  const compositeRoot = useCompositeRootContext();

  const compositeItem = createCompositeItem<TabsTabMetadata>({
    metadata: () => ({ disabled, id, value }),
  });

  const active = $derived(Object.is(value, root.value));

  let isNavigating = false;
  let isPressing = false;
  let isMainButton = false;

  // Keep highlighted index synced when active value changes externally
  $effect.pre(() => {
    const isActive = active;
    const idx = compositeItem.index;
    const highlightedIndex = compositeRoot.highlightedIndex;
    const isDisabled = disabled;
    const listEl = list.tabsListElement;

    if (isNavigating) {
      isNavigating = false;
      return;
    }

    if (!(isActive && idx > -1 && highlightedIndex !== idx)) {
      return;
    }

    if (listEl != null) {
      const activeEl = activeElement(ownerDocument(listEl));
      if (activeEl && contains(listEl, activeEl)) {
        return;
      }
    }

    if (!isDisabled) {
      compositeRoot.onHighlightedIndexChange(idx);
    }
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
    focusableWhenDisabled: () => true,
  });

  const tabAttachment: Attachment<HTMLElement> = (node) => {
    const cleanBtn = buttonAttachment(node);
    const cleanObs = list.registerTabResizeObserverElement(node);
    return () => {
      cleanObs();
      cleanBtn?.();
    };
  };

  function activate(event: Event): void {
    root.onValueChange(
      value,
      createChangeEventDetails(REASONS.none, event, undefined, {
        activationDirection: 'none',
      }),
    );
  }

  function handleClick(event: BaseUIEvent<MouseEvent>): void {
    if (active || disabled || event.button !== 0) return;
    activate(event);
  }

  function handleFocus(event: BaseUIEvent<FocusEvent>): void {
    if (active || disabled) return;
    if (list.activateOnFocus && (!isPressing || isMainButton)) {
      activate(event);
    }
  }

  function handlePointerDown(event: BaseUIEvent<PointerEvent>): void {
    if (active || disabled) return;
    isPressing = true;
    isMainButton = event.button === 0;
    const doc = ownerDocument(event.currentTarget as Element);

    function handlePointerEnd() {
      isPressing = false;
      isMainButton = false;
      doc.removeEventListener('pointerup', handlePointerEnd);
      doc.removeEventListener('pointercancel', handlePointerEnd);
    }

    doc.addEventListener('pointerup', handlePointerEnd);
    doc.addEventListener('pointercancel', handlePointerEnd);
  }

  function handleKeyDownCapture(): void {
    isNavigating = true;
  }

  const tabPanelId = $derived(root.getTabPanelIdByValue(value));

  const componentState = $derived<TabsTabState>({
    disabled,
    active,
    orientation: root.orientation,
    tabActivationDirection: root.tabActivationDirection,
  });

  const renderProps = $derived([
    compositeItem.getProps(),
    {
      role: 'tab',
      'aria-controls': tabPanelId,
      'aria-selected': active,
      id,
      onclick: handleClick,
      onfocus: handleFocus,
      onpointerdown: handlePointerDown,
      onkeydowncapture: handleKeyDownCapture,
      [ACTIVE_COMPOSITE_ITEM]: active ? '' : undefined,
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={tabsStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={tabAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
