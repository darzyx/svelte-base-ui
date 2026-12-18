<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { activeElement, closest } from '../../floating/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import { assertSelectFilterPart } from '../filter/SelectFilterState.svelte.js';
  import {
    createSelectFilterKeyDown,
    isRefocusingOwner,
    refocusOwner,
  } from '../filter/selectFilterKeyDown.js';
  import type { SelectInputProps, SelectInputState } from '../types.js';

  const NO_FORM_ID = 'base-ui-filter-input-no-form';

  let {
    id: idProp,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: SelectInputProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const store = useSelectRootContext(true);
  const runtime = assertSelectFilterPart('Input', store);

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  let composingValue = $state<string | null>(null);
  let isComposing = false;
  let arrowKeyPressed = false;
  let previousActiveItemId: string | undefined = undefined;

  const disabled = $derived(store!.disabled || disabledProp);
  const activeItemId = $derived(store!.highlightedItemId);
  const displayedValue = $derived(composingValue ?? runtime.displayedValue);

  const handleFilterKeyDown = createSelectFilterKeyDown({
    store: store!,
    getHasValue: () => runtime.displayedValue !== '',
    onTypingKey() {
      runtime.setKeyboardModality(true);
    },
  });

  // An arrow key that steps off the list back to the input only removes `aria-activedescendant`,
  // which Safari VoiceOver doesn't follow: its cursor stays on the option. Focus passing through
  // the popup, whose focus handler hands it straight back, moves the cursor to the input.
  $effect.pre(() => {
    const prevId = previousActiveItemId;
    previousActiveItemId = activeItemId;
    const wasArrow = arrowKeyPressed;
    arrowKeyPressed = false;

    const input = inputEl;
    if (
      !platform.engine.webkit ||
      !wasArrow ||
      prevId == null ||
      activeItemId != null ||
      input == null ||
      activeElement(ownerDocument(input)) !== input
    ) {
      return;
    }
    closest<HTMLElement>(input.parentNode, '[role="dialog"]')?.focus({ preventScroll: true });
    refocusOwner(input);
  });

  function commitValue(nextValue: string, nativeEvent: Event): void {
    // The input keeps focus until the popup unmounts. The query is held in place while it
    // animates out, so an edit made then must not change the committed value behind it.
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
    // Sync DOM value back if closed, controlled, or canceled so the field never diverges.
    const accepted = runtime.displayedValue;
    if (target.value !== accepted) {
      target.value = accepted;
    }
  }

  function oncompositionstart(event: CompositionEvent): void {
    // Some Android keyboards treat all typing as one composition.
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
    const target = event.currentTarget as HTMLInputElement;
    const nextValue = target.value;
    composingValue = null;
    commitValue(nextValue, event);
    const accepted = runtime.displayedValue;
    if (target.value !== accepted) {
      target.value = accepted;
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    runtime.setKeyboardModality(true);
    arrowKeyPressed = event.key.startsWith('Arrow');
    handleFilterKeyDown(event);
  }

  function onpointerdown(): void {
    runtime.setKeyboardModality(false);
  }

  function onmouseenter(event: MouseEvent): void {
    runtime.setKeyboardModality(false);
    // Take focus so typing filters immediately.
    if (store!.open) {
      refocusOwner(event.currentTarget as HTMLElement);
    }
  }

  function onfocus(event: FocusEvent): void {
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
    runtime.setInputFocusVisible(false);
  }

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      inputEl = input;
      runtime.setFocusOwner(input);
    });
    return () => {
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
        }
        if (runtime.focusOwner === input) {
          runtime.setFocusOwner(null);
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

  const componentState = $derived<SelectInputState>({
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
    {
      // Safari ignores `autocomplete="off"` for contacts AutoFill unless the name contains
      // "search". A `form` that names no element keeps the query out of any surrounding form.
      name: 'search',
      form: NO_FORM_ID,
    },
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
