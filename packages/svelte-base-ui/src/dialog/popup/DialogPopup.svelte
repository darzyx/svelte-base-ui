<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { FloatingFocusManager, InternalBackdrop } from '../../floating/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import {
    createDefaultInitialFocus,
    FOCUSABLE_POPUP_PROPS,
    getDisabledMountTransitionStyles,
  } from '../../utils/popups/popupHelpers.js';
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

  const componentState = $derived<DialogPopupState>({
    open: store.open,
    nested: store.nested,
    nestedDialogOpen: store.nestedDialogOpen,
    transitionStatus: store.transitionStatus,
  });

  const showInternalBackdrop = $derived(store.mounted && store.modal === true && !store.nested);

  const renderProps = $derived([
    store.floatingInteractionProps,
    {
      id: store.floatingId,
      role: store.role,
      'aria-modal': store.modal === true ? 'true' : undefined,
      'aria-labelledby': store.titleElementId,
      'aria-describedby': store.descriptionElementId,
      hidden: !store.mounted,
      style: {
        '--nested-dialogs': String(store.nestedOpenDialogCount),
      },
      ...FOCUSABLE_POPUP_PROPS,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

{#if showInternalBackdrop}
  <InternalBackdrop inert={inertValue(!store.open)} />
{/if}
<FloatingFocusManager
  context={store.floatingRootContext}
  openInteractionType={store.openMethod}
  modal={store.modal !== false}
  disabled={!store.mounted}
  initialFocus={resolvedInitialFocus}
  returnFocus={finalFocus}
  closeOnFocusOut={store.modal === false}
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
