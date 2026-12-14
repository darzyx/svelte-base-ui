<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import {
    useComboboxChipContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxChipRemoveProps } from '../types.js';

  let {
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxChipRemoveProps = $props();

  const store = useComboboxRootContext();
  const chip = useComboboxChipContext();
  const disabled = $derived(disabledProp || store.disabled);
  const blocked = $derived(disabled || store.readOnly);

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    tabIndex: () => -1,
    native: () => nativeButton,
  });

  function onmousedown(event: MouseEvent): void {
    // Keep focus inside Combobox.Input when removing a chip and avoid triggering Chips mousedown
    event.preventDefault();
    event.stopPropagation();
  }

  function onclick(event: MouseEvent): void {
    if (blocked) return;
    const details = chip.remove(event);
    if (!details?.isPropagationAllowed) {
      event.stopPropagation();
    }
    store.inputElement?.focus();
  }

  function onkeydown(event: KeyboardEvent): void {
    if (blocked) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const details = chip.remove(event);
      if (!details?.isPropagationAllowed) {
        event.stopPropagation();
      }
      store.inputElement?.focus();
    }
  }

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-label': 'Remove',
      'aria-disabled': disabled ? 'true' : undefined,
      onmousedown,
      onclick,
      onkeydown,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={button.buttonAttachment}
  props={renderProps}
>
  {#if children}
    {@render children()}
  {:else}
    ✕
  {/if}
</Render>
