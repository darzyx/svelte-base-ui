<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { activeElement } from '../../floating/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { useMenuRootContext, useMenuSubmenuRootContext } from '../MenuContext.svelte.js';
  import { assertMenuFilterPart } from '../filter/MenuFilterState.svelte.js';
  import { createMenuFilterKeyDown } from '../filter/getMenuFilterKeyAction.js';
  import { isRefocusingOwner, refocusOwner } from '../filter/refocusOwner.js';
  import type { MenuInputProps, MenuInputState } from '../types.js';

  let {
    id: idProp,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: MenuInputProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const store = useMenuRootContext(true);
  const runtime = assertMenuFilterPart('Input', store);
  const submenuContext = useMenuSubmenuRootContext();
  const direction = useDirection();

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  let composingValue = $state<string | null>(null);
  let isComposing = false;

  const disabled = $derived(store!.disabled || disabledProp);
  const activeItemId = $derived(store!.highlightedItemId);
  const displayedValue = $derived(composingValue ?? runtime.displayedValue);

  const handleFilterKeyDown = createMenuFilterKeyDown({
    store: store!,
    getRtl: () => direction.current === 'rtl',
    getHasValue: () => runtime.displayedValue !== '',
    submenuContext,
    onTypingKey() {
      runtime.setKeyboardModality(true);
    },
  });

  function commitValue(nextValue: string, nativeEvent: Event): void {
    if (!store!.open) {
      return;
    }
    const reason = nextValue === '' ? REASONS.inputClear : REASONS.inputChange;
    runtime.setValue(nextValue, createChangeEventDetails(reason, nativeEvent));
  }

  function oninput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    if (isComposing) {
      composingValue = target.value;
      return;
    }
    const nextValue = target.value;
    commitValue(nextValue, event);
    // Sync DOM value back if controlled or canceled so the field never diverges
    const accepted = runtime.displayedValue;
    if (target.value !== accepted) {
      target.value = accepted;
    }
  }

  function oncompositionstart(event: CompositionEvent): void {
    if (platform.os.android) {
      return;
    }
    isComposing = true;
    composingValue = (event.currentTarget as HTMLInputElement).value;
  }

  function oncompositionend(event: CompositionEvent): void {
    if (!isComposing) {
      return;
    }
    isComposing = false;
    const nextValue = (event.currentTarget as HTMLInputElement).value;
    composingValue = null;
    commitValue(nextValue, event);
    const accepted = runtime.displayedValue;
    if ((event.currentTarget as HTMLInputElement).value !== accepted) {
      (event.currentTarget as HTMLInputElement).value = accepted;
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    runtime.setKeyboardModality(true);
    store!.pointerModality = false;
    handleFilterKeyDown(event);
  }

  function onpointerdown(): void {
    runtime.setKeyboardModality(false);
  }

  function onmouseenter(event: MouseEvent): void {
    runtime.setKeyboardModality(false);
    if (store!.open) {
      refocusOwner(event.currentTarget as HTMLElement);
    }
  }

  function onfocus(event: FocusEvent): void {
    store!.setInputFocused(true);
    runtime.setInputFocusVisible(true);

    if (runtime.autoHighlight === 'always' || isRefocusingOwner()) {
      return;
    }
    const from = event.relatedTarget as HTMLElement | null;
    if (from !== null && store!.getItemElements().includes(from)) {
      store!.setHighlightedElement(null, false, false, REASONS.none, event);
    }
  }

  function onblur(): void {
    store!.setInputFocused(false);
    runtime.setInputFocusVisible(false);
  }

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      inputEl = input;
      store!.setVirtualFocusElement(input);
      store!.setInputFocused(activeElement(ownerDocument(input)) === input);
    });
    return () => {
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
        }
        if (store!.virtualFocusElement === input) {
          store!.setVirtualFocusElement(null);
          store!.setInputFocused(false);
        }
      });
    };
  };

  // Keep DOM input value synced when controlled value changes programmatically
  $effect.pre(() => {
    const val = displayedValue;
    if (inputEl && inputEl.value !== val) {
      inputEl.value = val;
    }
  });

  const componentState = $derived<MenuInputState>({
    highlighted: runtime.inputFocusVisible && (!runtime.keyboardModality || activeItemId == null),
  });

  const renderProps = $derived([
    {
      id,
      type: 'text',
      disabled,
      role: 'searchbox' as const,
      inputmode: 'search' as const,
      autocomplete: 'off',
      spellcheck: false,
      autocorrect: 'off',
      autocapitalize: 'none',
      'aria-controls': runtime.listId,
      'aria-activedescendant': activeItemId,
      value: displayedValue,
      oncompositionstart,
      oncompositionend,
      oninput,
      onkeydown,
      onpointerdown,
      onmouseenter,
      onfocus,
      onblur,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={inputAttachment}
  props={renderProps}
/>
