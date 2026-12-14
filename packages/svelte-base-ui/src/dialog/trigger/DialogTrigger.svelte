<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { CLICK_TRIGGER_IDENTIFIER, createClick } from '../../floating/index.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogStore } from '../store/DialogStore.svelte.js';
  import type { DialogTriggerProps, DialogTriggerState } from '../types.js';

  const triggerMapping: StateAttributesMapping<DialogTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '', 'data-pressed': '' } : null;
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  let {
    id: idProp,
    disabled = false,
    nativeButton = true,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = useDialogRootContext<Payload>(true);

  const store = $derived.by<DialogStore<Payload>>(() => {
    if (handle) {
      return handle.store;
    }
    if (contextStore) {
      return contextStore;
    }
    throw new Error(
      'Base UI: <Dialog.Trigger> must be rendered inside <Dialog.Root> or given a `handle` prop.',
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

  const interactionTracker = createOpenInteractionType(() => store.open);

  $effect.pre(() => {
    if (interactionTracker.openMethod != null) {
      store.openMethod = interactionTracker.openMethod;
    }
  });

  const click = createClick(() => store.floatingRootContext, {
    enabled: () => !disabled,
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<DialogTriggerState>({
    open: isActiveTrigger,
    disabled,
  });

  const renderProps = $derived([
    click().reference,
    interactionTracker.triggerProps,
    {
      id,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': isActiveTrigger,
      'aria-controls': isActiveTrigger ? store.floatingId : undefined,
      [CLICK_TRIGGER_IDENTIFIER]: '',
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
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
