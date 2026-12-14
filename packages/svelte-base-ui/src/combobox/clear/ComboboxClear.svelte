<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxClearProps, ComboboxClearState } from '../types.js';

  let {
    disabled: disabledProp = false,
    keepMounted = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxClearProps = $props();

  const store = useComboboxRootContext();
  const disabled = $derived(disabledProp || store.disabled || store.readOnly);
  const hasVal = $derived(store.hasValue());
  const shouldRender = $derived(keepMounted || hasVal);

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    store.clear(event);
  }

  const componentState = $derived<ComboboxClearState>({ disabled });

  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-label': 'Clear selection',
      hidden: keepMounted && !hasVal ? true : undefined,
      onclick,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

{#if shouldRender}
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
{/if}
