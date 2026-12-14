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
      'Base UI: <Dialog.Trigger> must be used within <Dialog.Root> or provided with a handle.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let registrationCleanup: (() => void) | null = null;
  let registeredKey: { store: DialogStore<Payload>; id: string; el: HTMLElement } | null = null;

  function syncTriggerRegistration(el: HTMLElement | null): void {
    if (!el) {
      registrationCleanup?.();
      registrationCleanup = null;
      registeredKey = null;
      return;
    }
    const currentStore = untrack(() => store);
    const currentId = untrack(() => id);
    if (
      registeredKey &&
      registeredKey.el === el &&
      registeredKey.store === currentStore &&
      registeredKey.id === currentId
    ) {
      return;
    }
    registrationCleanup?.();
    registrationCleanup = null;
    registeredKey = null;

    registeredKey = { store: currentStore, id: currentId, el };
    registrationCleanup = currentStore.registerTrigger(
      currentId,
      el,
      untrack(() => payload),
    );
  }

  const isActiveTrigger = $derived(store.isOpenedByTrigger(id));
  const controlsId = $derived(store.getTriggerPopupId(id));

  $effect.pre(() => {
    void store;
    void id;
    const el = triggerElement;
    syncTriggerRegistration(el);
    return () => {
      syncTriggerRegistration(null);
    };
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  const interactionTracker = createOpenInteractionType(
    () => store.open,
    (type) => {
      if (type != null) {
        store.openMethod = type;
      }
    },
  );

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
      syncTriggerRegistration(node);
    });
    const cleanBtn = buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
          syncTriggerRegistration(null);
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
    store.triggerInteractionProps,
    interactionTracker.triggerProps,
    {
      id,
      'aria-haspopup': 'dialog' as const,
      'aria-expanded': isActiveTrigger,
      'aria-controls': controlsId,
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
