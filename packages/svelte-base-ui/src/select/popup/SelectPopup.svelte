<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createTypeahead, FloatingFocusManager } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import {
    useSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectPopupProps, SelectPopupState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectPopupProps = $props();

  const store = useSelectRootContext();
  const positioner = useSelectPositionerContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

  createOpenChangeComplete({
    enabled: () => store.open,
    open: () => store.open,
    getElement: () => popupElement,
    onComplete() {
      if (store.open) {
        store.onOpenChangeComplete?.(true);
      }
    },
  });

  // Highlight selected or first option when opened
  $effect(() => {
    if (store.open && popupElement) {
      queueMicrotask(() => {
        if (store.open && !store.highlightedElement) {
          store.highlightSelectedOrFirst(true);
        }
      });
    }
  });

  const typeahead = createTypeahead(store.floatingRootContext, {
    enabled: () => store.open && !store.disabled,
    listRef: () => store.getItemLabels(),
    activeIndex: () => store.getActiveIndex(),
    onTypingChange(typing) {
      store.setIsTyping(typing);
    },
    onMatch(index) {
      store.highlightIndex(index, true);
    },
  });

  function onkeydown(event: KeyboardEvent): void {
    if (store.disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      store.moveHighlight(1, true);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      store.moveHighlight(-1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      store.moveHighlight('first', true);
    } else if (event.key === 'End') {
      event.preventDefault();
      store.moveHighlight('last', true);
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

  const componentState = $derived<SelectPopupState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    typeahead().floating,
    {
      id: store.hasListPart ? undefined : store.floatingId,
      role: store.hasListPart ? undefined : 'listbox',
      'aria-multiselectable': !store.hasListPart && store.multiple ? 'true' : undefined,
      ...FOCUSABLE_POPUP_PROPS,
      onkeydown,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  modal={store.modal}
  disabled={!store.mounted}
  initialFocus={() => popupElement}
  returnFocus={true}
  restoreFocus="popup"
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
