<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxClearProps, ComboboxClearState } from '../types.js';

  const clearStateAttributesMapping: StateAttributesMapping<ComboboxClearState> = {
    ...popupTransitionStateMapping,
    visible: (value) => (value ? { 'data-visible': '' } : null),
  };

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
  const disabled = $derived(disabledProp || store.disabled);
  const blocked = $derived(disabled || store.readOnly);
  const visible = $derived(store.hasValue());

  let clearElement = $state.raw<HTMLElement | null>(null);

  const unmountLifecycle = createUnmountAfterClose({
    open: () => visible,
    getElement: () => clearElement,
    preventUnmountOnClose: () => false,
    setPreventUnmountOnClose: () => {},
    onUnmount: () => {},
  });

  const shouldRender = $derived(keepMounted || unmountLifecycle.mounted);

  const button = createButton({
    disabled: () => disabled,
    tabIndex: () => -1,
    native: () => nativeButton,
  });

  function onmousedown(event: MouseEvent): void {
    // Keep focus inside Combobox.Input when clicking Clear
    event.preventDefault();
  }

  function onclick(event: MouseEvent): void {
    if (blocked) return;
    store.clear(event);
  }

  const clearAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      clearElement = node;
      store.setClearElement(node);
    });
    const cleanBtn = button.buttonAttachment(node);
    return () => {
      cleanBtn?.();
      untrack(() => {
        if (clearElement === node) {
          clearElement = null;
        }
        if (store.clearElement === node) {
          store.setClearElement(null);
        }
      });
    };
  };

  const componentState = $derived<ComboboxClearState>({
    disabled,
    visible,
    transitionStatus: unmountLifecycle.transitionStatus,
  });

  const renderProps = $derived([
    {
      type: nativeButton ? 'button' : undefined,
      tabindex: -1,
      'aria-label': 'Clear selection',
      hidden: keepMounted && !unmountLifecycle.mounted ? true : undefined,
      onmousedown,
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
    stateAttributesMapping={clearStateAttributesMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={clearAttachment}
    props={renderProps}
  >
    {#if children}
      {@render children()}
    {:else}
      ✕
    {/if}
  </Render>
{/if}
