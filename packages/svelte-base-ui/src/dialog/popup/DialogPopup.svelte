<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { COMPOSITE_KEYS } from '../../internals/composite/composite.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { FloatingFocusManager } from '../../floating/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    createDefaultInitialFocus,
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
  import { useDialogPortalContext } from '../portal/DialogPortalContext.svelte.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogPopupProps, DialogPopupState } from '../types.js';

  const popupMapping: StateAttributesMapping<DialogPopupState> = {
    ...popupTransitionStateMapping,
    nestedDialogOpen(value) {
      return value ? { 'data-nested-dialog-open': '' } : null;
    },
  };

  let {
    initialFocus,
    finalFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogPopupProps = $props();

  const store = useDialogRootContext();
  useDialogPortalContext();

  let popupElement = $state.raw<HTMLElement | null>(null);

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

  const resolvedInitialFocus = $derived(
    initialFocus === undefined
      ? createDefaultInitialFocus(() => popupElement)
      : initialFocus,
  );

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

  const componentState = $derived<DialogPopupState>({
    open: store.open,
    nested: store.nested,
    nestedDialogOpen: store.nestedDialogOpen,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: store.floatingId,
      role: store.role,
      'aria-modal': store.modal === true ? 'true' : undefined,
      'aria-labelledby': store.titleElementId,
      'aria-describedby': store.descriptionElementId,
      hidden: !store.mounted,
      onkeydown(event: KeyboardEvent) {
        if (COMPOSITE_KEYS.has(event.key)) {
          event.stopPropagation();
        }
      },
      onclickcapture() {
        store.markAncestorsInsideTree();
      },
      onmousedowncapture() {
        store.markAncestorsInsideTree();
      },
      onpointerdowncapture() {
        store.markAncestorsInsideTree();
      },
      style: {
        '--nested-dialogs': String(store.nestedOpenDialogCount),
      },
      ...FOCUSABLE_POPUP_PROPS,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={store.modal !== false}
  disabled={!store.mounted}
  initialFocus={resolvedInitialFocus}
  returnFocus={finalFocus}
  closeOnFocusOut={!store.disablePointerDismissal}
  restoreFocus="popup"
>
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={popupMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={popupAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
</FloatingFocusManager>
