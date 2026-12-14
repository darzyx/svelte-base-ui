<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import {
    useComboboxChipContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxChipRemoveProps } from '../types.js';

  let {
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
  const disabled = $derived(store.disabled || store.readOnly);

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  function onmousedown(event: MouseEvent): void {
    // Keep focus inside Combobox.Input when removing a chip
    event.preventDefault();
  }

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    chip.remove(event);
    store.inputElement?.focus();
  }

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-label': 'Remove',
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
