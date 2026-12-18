<script lang="ts">
  import { untrack } from 'svelte';
  import { NOOP } from '../../internals/noop.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useFieldsetRootContext } from '../../fieldset/root/FieldsetRootContext.svelte.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { setPasswordFieldRootContext } from './PasswordFieldRootContext.svelte.js';
  import type {
    PasswordFieldRootChangeEventReason,
    PasswordFieldRootProps,
    PasswordFieldRootState,
  } from '../types.js';

  let {
    id: idProp,
    revealed = $bindable<boolean | undefined>(),
    defaultRevealed = false,
    onRevealedChange,
    disabled: disabledProp = false,
    children,
  }: PasswordFieldRootProps = $props();

  // A native `<fieldset disabled>` doesn't disable a non-native toggle, so the Fieldset's state is
  // read directly, as `Field.Root` does, for a field that isn't wrapped in one.
  const fieldset = useFieldsetRootContext(true);
  const field = useFieldRootContext();
  const disabled = $derived(Boolean(fieldset?.disabled) || field.disabled || disabledProp);

  // A Field control resolves its id as `controlId ?? id`. Inside a Field, an input without an
  // explicit id takes the Field's id, so only a standalone input needs a generated one.
  const labelable = useLabelableContext();
  const defaultId = $props.id();
  const fallbackInputId = $derived(
    idProp ?? (labelable.registerControlId === NOOP ? defaultId : undefined),
  );

  // An id on the input or its render element wins, so the Input publishes it once mounted.
  let renderedInputId = $state<string | undefined>(undefined);
  const inputId = $derived(
    (renderedInputId ?? labelable.controlId ?? fallbackInputId) || undefined,
  );

  const revealedState = createControllableState<boolean>({
    prop: () => revealed,
    onPropWrite: (next) => {
      revealed = next;
    },
    defaultValue: () => Boolean(defaultRevealed),
    name: 'PasswordField',
    state: 'revealed',
  });

  const isControlled = $derived(revealedState.isControlled);
  const initialRevealed = untrack(() => revealedState.current);

  const inputRef: { current: HTMLInputElement | null } = { current: null };
  // Uncontrolled, the visibility that the latest accepted change leads to. A handler can toggle,
  // reset and submit in one go, before any of them renders, so each change applies to the one
  // before it.
  let pendingRevealed = initialRevealed;

  // Submitting the owning form hides the password, and resetting it restores the initial
  // visibility. Neither has to happen before the browser reads the form, because `autocomplete`
  // and mounting as a password protect the value whatever its type is then.
  function requestRevealed(
    reason: PasswordFieldRootChangeEventReason,
    event: Event,
    trigger?: Element,
  ): void {
    const controlled = isControlled;
    const currentRevealed = controlled ? revealedState.current : pendingRevealed;

    let nextRevealed = !currentRevealed;
    if (reason === REASONS.formSubmit) {
      nextRevealed = false;
    } else if (reason === REASONS.formReset) {
      nextRevealed = initialRevealed;
    }

    // A controlled parent may not have applied an earlier change yet, such as a reveal in a
    // transition, so a submit or reset is always reported.
    const alwaysReported = controlled && reason !== REASONS.none;
    if (nextRevealed === currentRevealed && !alwaysReported) {
      return;
    }

    const eventDetails = createChangeEventDetails(reason, event as never, trigger);
    onRevealedChange?.(nextRevealed, eventDetails);

    if (eventDetails.isCanceled) {
      return;
    }

    if (!controlled) {
      pendingRevealed = nextRevealed;
    }

    revealedState.set(nextRevealed);
  }

  const componentState = $derived<PasswordFieldRootState>({
    ...field.state,
    disabled,
    revealed: revealedState.current,
  });

  setPasswordFieldRootContext({
    get state() {
      return componentState;
    },
    requestRevealed,
    get inputId() {
      return inputId;
    },
    get fallbackInputId() {
      return fallbackInputId;
    },
    setRenderedInputId(id) {
      untrack(() => {
        renderedInputId = id;
      });
    },
    inputRef,
  });
</script>

{@render children?.()}
