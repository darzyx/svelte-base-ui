<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxTriggerProps, ComboboxTriggerState } from '../types.js';

  let {
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxTriggerProps = $props();

  const store = useComboboxRootContext();
  const disabled = $derived(disabledProp || store.disabled);

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  let lastPointerType = '';

  function onpointerdown(event: PointerEvent): void {
    lastPointerType = event.pointerType;
  }

  function onmousedown(event: MouseEvent): void {
    // Prevent blurring Combobox.Input on mouse clicks; skip on touch so iOS doesn't pop the virtual keyboard
    if (lastPointerType !== 'touch') {
      event.preventDefault();
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled || store.readOnly) return;
    const isTouch = lastPointerType === 'touch';
    lastPointerType = '';
    store.setOpen(
      !store.open,
      createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget as HTMLElement),
    );
    if (!isTouch) {
      store.inputElement?.focus();
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setTriggerElement(node);
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      cleanupButton?.();
      untrack(() => {
        if (store.triggerElement === node) {
          store.setTriggerElement(null);
        }
      });
    };
  };

  const componentState = $derived<ComboboxTriggerState>({
    open: store.open,
    disabled,
  });

  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-haspopup': 'listbox' as const,
      'aria-expanded': store.open ? 'true' : 'false',
      'aria-controls': store.mounted ? store.floatingId : undefined,
      onpointerdown,
      onmousedown,
      onclick,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
