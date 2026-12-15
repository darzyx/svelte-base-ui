<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    createFocus,
    createHoverReferenceInteraction,
    safePolygon,
  } from '../../floating/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePreviewCardRootContext } from '../root/PreviewCardContext.svelte.js';
  import type { PreviewCardStore } from '../store/PreviewCardStore.svelte.js';
  import { getInlineRectTriggerProps } from '../utils/inlineRect.js';
  import type { PreviewCardTriggerProps, PreviewCardTriggerState } from '../types.js';

  const OPEN_DELAY = 600;
  const CLOSE_DELAY = 300;

  const triggerMapping: StateAttributesMapping<PreviewCardTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
  };

  let {
    id: idProp,
    delay = OPEN_DELAY,
    closeDelay = CLOSE_DELAY,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PreviewCardTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = usePreviewCardRootContext<Payload>(true);

  const store = $derived.by<PreviewCardStore<Payload>>(() => {
    if (handle) {
      return handle.store;
    }
    if (contextStore) {
      return contextStore;
    }
    throw new Error(
      'Base UI: <PreviewCard.Trigger> must be either used within a <PreviewCard.Root> component or provided with a handle.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);

  const isTriggerActive = $derived(
    store.activeTriggerId != null
      ? store.activeTriggerId === id
      : store.activeTriggerElement != null && store.activeTriggerElement === triggerElement,
  );
  const isOpenedByThisTrigger = $derived(store.open && isTriggerActive);
  const isMountedByThisTrigger = $derived(store.mounted && isTriggerActive);

  $effect.pre(() => {
    const el = triggerElement;
    if (!el) {
      return undefined;
    }
    return store.registerTrigger(
      id,
      el,
      untrack(() => payload),
    );
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  $effect.pre(() => {
    if (isMountedByThisTrigger || store.context.triggerElements.size <= 1) {
      store.setCloseDelay(closeDelay);
    }
  });

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    move: () => false,
    delay: () => ({ open: delay, close: closeDelay }),
    handleClose: () => safePolygon(),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isTriggerActive || store.context.triggerElements.size <= 1,
    isClosing: () => store.transitionStatus === 'ending',
    mouseOnly: () => true,
  });

  const focus = createFocus(() => store.floatingRootContext, {
    delay: () => delay,
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    return () => {
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<PreviewCardTriggerState>({
    open: isOpenedByThisTrigger,
  });

  const appliedTriggerProps = $derived(
    isMountedByThisTrigger ? store.triggerInteractionProps : undefined,
  );

  const inlineRectProps = $derived(
    getInlineRectTriggerProps(store.context.inlineRectCoordsRef, () => isOpenedByThisTrigger),
  );

  const renderProps = $derived([
    hoverRef(),
    focus().reference,
    appliedTriggerProps,
    inlineRectProps,
    { id },
    restProps,
  ]);
</script>

<Render
  defaultTagName="a"
  {render}
  state={componentState}
  stateAttributesMapping={triggerMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
