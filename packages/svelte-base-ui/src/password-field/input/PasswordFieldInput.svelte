<script lang="ts" generics="El extends HTMLElement = HTMLInputElement">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isShadowRoot } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { NOOP } from '../../internals/noop.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { useCSPContext } from '../../internals/csp-context/index.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { ownerDocument } from '../../utils/owner.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import type { FieldControlState } from '../../field/types.js';
  import { usePasswordFieldRootContext } from '../root/PasswordFieldRootContext.svelte.js';
  import PasswordFieldInputRenderBridge from './PasswordFieldInputRenderBridge.svelte';
  import type { PasswordFieldInputProps, PasswordFieldInputState } from '../types.js';

  const IS_SERVER = typeof window === 'undefined';
  const HIDE_NATIVE_REVEAL_CLASS_NAME = 'base-ui-hide-native-reveal';
  const HIDE_NATIVE_REVEAL_CSS = `.${HIDE_NATIVE_REVEAL_CLASS_NAME}::-ms-reveal{display:none}`;

  let {
    id: idProp,
    name: nameProp,
    value = $bindable<string | number | readonly string[] | undefined>(),
    defaultValue,
    onValueChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<El | null | undefined>(),
    ...restProps
  }: PasswordFieldInputProps<El> = $props();

  const root = usePasswordFieldRootContext();
  const field = useFieldRootContext();
  const form = useFormContext();
  const labelable = useLabelableContext();
  const csp = useCSPContext();
  const generatedId = $props.id();
  const enterValidationTimeout = createTimeout();

  // The Root owns `disabled`, so the input and the toggle share it.
  const disabled = $derived(root.state.disabled);
  const name = $derived(field.name ?? nameProp ?? undefined);

  // If a custom `render` snippet supplies its own `id` on the rendered DOM element,
  // `domOverrideId` captures it once mounted so Field.Label and Toggle's `aria-controls` follow it.
  let domOverrideId = $state<string | undefined>(undefined);
  const propResolvedId = $derived(idProp ?? root.fallbackInputId);
  const effectiveId = $derived(domOverrideId !== undefined ? domOverrideId : propResolvedId);

  const controlId = createLabelableId({
    id: () => effectiveId,
    defaultId: generatedId,
  });

  const resolvedInputId = $derived(
    domOverrideId !== undefined
      ? domOverrideId
      : idProp !== undefined
        ? idProp
        : labelable.registerControlId !== NOOP
          ? controlId()
          : root.fallbackInputId,
  );

  const isControlled = $derived(value !== undefined);
  // The DOM value is always a string, so dirty comparisons must serialize the controlled value.
  const serializedValue = $derived(value == null ? undefined : String(value));

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const controlRefObj: { current: HTMLElement | null } = { current: null };
  let lastUncontrolledValue = untrack(() => (defaultValue == null ? '' : String(defaultValue)));

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => inputEl,
  );

  function getValueFromInput(): string | undefined {
    if (field.validation.inputRef.current) {
      return field.validation.inputRef.current.value;
    }
    if (defaultValue !== undefined) {
      return String(defaultValue);
    }
    return '';
  }

  createRegisterFieldControl({
    controlRef: controlRefObj,
    id: () => resolvedInputId ?? controlId(),
    value: () => serializedValue,
    getFormValue: getValueFromInput,
    enabled: () => !disabled,
    name: () => nameProp ?? undefined,
  });

  // Sync filled state after DOM reflects value / defaultValue updates.
  $effect(() => {
    void defaultValue;
    const currentValue = serializedValue ?? inputEl?.value;
    if (currentValue !== undefined) {
      field.setFilled(currentValue !== '');
      if (!isControlled) {
        lastUncontrolledValue = currentValue;
      }
    }
  });

  // Sync dirty, errors, and validation when a controlled value changes.
  let prevSerializedValue = untrack(() => serializedValue);
  $effect.pre(() => {
    const current = serializedValue;
    if (current === prevSerializedValue) {
      return;
    }
    prevSerializedValue = current;
    if (current === undefined) {
      return;
    }

    form.clearErrors(name);
    field.setDirty(current !== (field.validityData.initialValue ?? ''));
    field.validation.change(current);
  });

  // A field that starts revealed mounts as `type="password"` and switches to text once mounted.
  // WebKit, Blink and Gecko all remember that a field has been a password field and keep
  // treating it as one once it's revealed, so they still offer to save a password typed while it
  // shows as text. A field that starts hidden already mounts as one, so it doesn't re-render.
  // This keeps the server-rendered markup masked too.
  let maskedForMount = $state(untrack(() => root.state.revealed));
  const showsText = $derived(root.state.revealed && !maskedForMount);

  // The last native input attached. A ref/attachment that reattaches to the same input must not
  // switch its type again: that clears the browser's undo history.
  let lastInput: HTMLInputElement | null = null;

  function ensureHideNativeRevealStyle(node: HTMLElement): void {
    if (csp.disableStyleElements) {
      return;
    }
    const rootNode = node.getRootNode();
    const target: ShadowRoot | HTMLHeadElement | null = isShadowRoot(rootNode)
      ? rootNode
      : ownerDocument(node).head;
    if (!target || target.querySelector('style[data-base-ui-hide-native-reveal]')) {
      return;
    }
    const doc = ownerDocument(node);
    const styleEl = doc.createElement('style');
    styleEl.setAttribute('data-base-ui-hide-native-reveal', '');
    if (csp.nonce) {
      styleEl.nonce = csp.nonce;
    }
    styleEl.textContent = HIDE_NATIVE_REVEAL_CSS;
    target.appendChild(styleEl);
  }

  // The input's form is read when the events fire, so a late or changed form owner is followed.
  function handleFormEvent(event: Event): void {
    const input = root.inputRef.current;
    if (input && event.target === input.form) {
      root.requestRevealed(
        event.type === 'submit' ? REASONS.formSubmit : REASONS.formReset,
        event,
      );
    }
  }

  function syncDomIdOverride(input: HTMLInputElement): void {
    const expectedId = untrack(() =>
      idProp !== undefined
        ? idProp
        : labelable.registerControlId !== NOOP
          ? controlId()
          : root.fallbackInputId,
    );
    const actualId = input.getAttribute('id') ?? undefined;
    if (actualId !== expectedId) {
      domOverrideId = actualId;
    } else if (domOverrideId !== undefined) {
      domOverrideId = undefined;
    }
  }

  const inputAttachment: Attachment<El> = (node) => {
    const input = node as unknown as HTMLInputElement;

    untrack(() => {
      inputEl = input;
      root.inputRef.current = input;
      controlRefObj.current = input;
      field.validation.inputRef.current = input;

      ensureHideNativeRevealStyle(input);

      // A native input that replaces another one while revealed is created as text. Making it a
      // password field once gives it the same classification as the first one.
      if (input !== lastInput && input.type !== 'password') {
        const type = input.type;
        input.type = 'password';
        input.type = type;
      }

      lastInput = input;
      maskedForMount = false;

      if (render !== undefined) {
        syncDomIdOverride(input);
      }
    });

    let idObserver: MutationObserver | undefined;
    if (untrack(() => render !== undefined) && typeof MutationObserver !== 'undefined') {
      idObserver = new MutationObserver(() => {
        syncDomIdOverride(input);
      });
      idObserver.observe(input, { attributes: true, attributeFilter: ['id'] });
    }

    $effect.pre(() => {
      const publishedId = effectiveId === root.fallbackInputId ? undefined : effectiveId;
      root.setRenderedInputId(publishedId);
    });

    // Capture listeners run before a form handler can stop propagation. `submit` and `reset`
    // don't leave a shadow root, so the input's shadow root is listened to as well as its
    // document, which also covers an input moved into its form after it attaches.
    const doc = ownerDocument(input);
    const attachedTargets = new Set<Document | ShadowRoot>();
    const listenerCleanups: Array<() => void> = [];
    let detached = false;

    function attachFormListeners(target: Document | ShadowRoot): void {
      if (detached || attachedTargets.has(target)) {
        return;
      }
      attachedTargets.add(target);
      listenerCleanups.push(
        addEventListener(target, 'reset', handleFormEvent, true),
        addEventListener(target, 'submit', handleFormEvent, true),
      );
    }

    function syncRootBindings(): void {
      if (detached) {
        return;
      }
      attachFormListeners(doc);
      const rootNode = input.getRootNode();
      if (isShadowRoot(rootNode)) {
        attachFormListeners(rootNode);
        ensureHideNativeRevealStyle(input);
      }
    }

    syncRootBindings();

    // A surrounding Portal attachment moves the DOM node into its target container inside
    // an $effect, which may run after child attachments. Re-check once effects settle.
    queueMicrotask(syncRootBindings);

    return () => {
      detached = true;
      idObserver?.disconnect();
      mergeCleanups(...listenerCleanups)();
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
        }
        if (root.inputRef.current === input) {
          root.inputRef.current = null;
        }
        if (controlRefObj.current === input) {
          controlRefObj.current = null;
        }
        if (field.validation.inputRef.current === input) {
          field.validation.inputRef.current = null;
        }
        domOverrideId = undefined;
        root.setRenderedInputId(undefined);
      });
    };
  };

  function handleInput(event: BaseUIEvent<Event>): void {
    const target = event.currentTarget as HTMLInputElement;
    const inputValue = target.value;
    const details = createChangeEventDetails(REASONS.none, event);

    onValueChange?.(inputValue, details);

    if (isControlled) {
      if (details.isCanceled) {
        target.value = serializedValue ?? '';
        return;
      }
      // Support Svelte 5 `bind:value` when neither `onValueChange` nor a user input/change handler manages writes.
      if (!event.defaultPrevented && !onValueChange && !restProps.oninput && !restProps.onchange) {
        value = inputValue;
      }
      return;
    }

    if (details.isCanceled) {
      target.value = lastUncontrolledValue;
      return;
    }

    lastUncontrolledValue = inputValue;

    // `validation.change` reads `markedDirty`, so update dirty before validating.
    field.setDirty(inputValue !== (field.validityData.initialValue ?? ''));
    field.setFilled(inputValue !== '');

    if (!event.defaultPrevented) {
      form.clearErrors(name);
      field.validation.change(inputValue);
    }
  }

  function handleFocus(): void {
    setFieldFocused(true);
  }

  function handleBlur(event: BaseUIEvent<FocusEvent>): void {
    field.setTouched(true);
    setFieldFocused(false);

    if (field.validationMode === 'onBlur') {
      const inputValue = (event.currentTarget as HTMLInputElement).value;
      void field.validation.commit(inputValue);

      if (isControlled) {
        queueMicrotask(() => {
          const nextValue = field.validation.inputRef.current?.value;
          if (
            nextValue !== undefined &&
            nextValue !== inputValue &&
            nextValue !== (field.validityData.initialValue ?? '')
          ) {
            void field.validation.commit(nextValue);
          }
        });
      }
    }
  }

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    const currentTarget = event.currentTarget as HTMLElement;
    if (currentTarget.tagName === 'INPUT' && event.key === 'Enter') {
      field.setTouched(true);
      const input = currentTarget as HTMLInputElement;
      const formEl = input.form;
      if (formEl && formEl === form.elementRef.current && !event.defaultPrevented) {
        const submitCount = form.submitCount;
        // Implicit submission runs after keydown. Fall back unless Form handles it first.
        enterValidationTimeout.start(0, () => {
          if (form.submitCount === submitCount) {
            void field.validation.commit(input.value);
          }
        });
      } else {
        void field.validation.commit(input.value);
      }
    }
  }

  const ownerState = $derived<FieldControlState>({
    ...field.state,
    disabled,
  });

  const componentState = $derived<PasswordFieldInputState>({
    ...ownerState,
    revealed: root.state.revealed,
  });

  const valueProps = $derived(
    isControlled
      ? { value }
      : defaultValue !== undefined
        ? IS_SERVER
          ? { value: defaultValue }
          : { defaultValue }
        : {},
  );

  const renderProps = $derived([
    // Password-friendly defaults; consumer props override them.
    {
      autocomplete: 'current-password',
      autocapitalize: 'off',
      autocorrect: 'off',
      spellcheck: false,
    },
    {
      id: resolvedInputId,
      name,
      disabled,
      'aria-labelledby': labelable.labelId,
      ...valueProps,
      oninput: handleInput,
      onfocus: handleFocus,
      onblur: handleBlur,
      onkeydown: handleKeyDown,
    },
    restProps,
    (props: Record<PropertyKey, any>) => field.validation.getValidationProps(disabled, props),
    // Hides the browser's own reveal button, through the style rendered above.
    { class: HIDE_NATIVE_REVEAL_CLASS_NAME },
    // The input owns `type` and `disabled`, so a spread prop can't break switching or root disabling.
    // While revealed, `autocomplete` is off, which keeps the value out of autofill history whatever
    // the submission path.
    showsText ? { type: 'text', autocomplete: 'off', disabled } : { type: 'password', disabled },
  ]);
</script>

<svelte:head>
  {#if !csp.disableStyleElements}
    {@html `<style${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''} data-base-ui-hide-native-reveal>${HIDE_NATIVE_REVEAL_CSS}</style>`}
  {/if}
</svelte:head>

{#if render}
  <!-- A Base UI Input used as the render element keeps this input as the Field's control. -->
  <PasswordFieldInputRenderBridge {ownerState} ownerName={name}>
    <Render
      defaultTagName="input"
      {render}
      state={componentState}
      stateAttributesMapping={fieldValidityMapping}
      class={classProp}
      style={styleProp}
      bind:ref
      attachment={inputAttachment}
      props={renderProps}
    />
  </PasswordFieldInputRenderBridge>
{:else}
  <Render
    defaultTagName="input"
    state={componentState}
    stateAttributesMapping={fieldValidityMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={inputAttachment}
    props={renderProps}
  />
{/if}
