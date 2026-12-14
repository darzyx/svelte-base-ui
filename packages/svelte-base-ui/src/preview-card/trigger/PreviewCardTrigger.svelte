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
      'Base UI: <PreviewCard.Trigger> must be rendered inside <PreviewCard.Root> or given a `handle` prop.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);

  const isActiveTrigger = $derived(
    store.open &&
      (store.activeTriggerId === id ||
        (store.activeTriggerElement != null && store.activeTriggerElement === triggerElement) ||
        (!handle && store.activeTriggerId == null && store.activeTriggerElement == null)),
  );

  $effect.pre(() => {
    const el = triggerElement;
    if (!el) {
      return undefined;
    }
    return store.registerTrigger(id, el, untrack(() => payload));
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  $effect.pre(() => {
    if (isActiveTrigger || store.context.triggerElements.size <= 1) {
      store.setCloseDelay(closeDelay);
    }
  });

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    move: () => false,
    delay: () => ({ open: delay, close: closeDelay }),
    handleClose: () => safePolygon(),
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isActiveTrigger || store.context.triggerElements.size <= 1,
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
    open: isActiveTrigger,
  });

  const renderProps = $derived([
    { id },
    hoverRef(),
    focus().reference,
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
