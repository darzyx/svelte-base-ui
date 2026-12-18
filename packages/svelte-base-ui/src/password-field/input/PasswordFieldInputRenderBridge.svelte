<script lang="ts">
  import type { Snippet } from 'svelte';
  import { NOOP } from '../../internals/noop.js';
  import {
    setFieldRootContext,
    useFieldRootContext,
    type FieldRootState,
    type FieldValidation,
  } from '../../internals/field-root-context/index.js';
  import {
    setLabelableContext,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { setFormContext, useFormContext } from '../../internals/form-context/index.js';

  let {
    ownerState,
    ownerName,
    children,
  }: {
    ownerState: FieldRootState;
    ownerName: string | undefined;
    children: Snippet;
  } = $props();

  const outerField = useFieldRootContext();
  const outerLabelable = useLabelableContext();
  const outerForm = useFormContext();

  const passiveValidation: FieldValidation = {
    commit: NOOP,
    change: NOOP,
    getInputValidationProps: (props = {}) => props,
    getValidationProps: (_disabled, props = {}) => props,
    inputRef: { current: null },
    registeredInputs: new Map(),
    registerInput: () => NOOP,
    getInputControl: () => null,
  };

  setFieldRootContext({
    get invalid() {
      return outerField.invalid;
    },
    get name() {
      return outerField.name;
    },
    get disabled() {
      return ownerState.disabled;
    },
    get touched() {
      return outerField.touched;
    },
    get dirty() {
      return outerField.dirty;
    },
    get filled() {
      return outerField.filled;
    },
    get focused() {
      return outerField.focused;
    },
    get valid() {
      return outerField.valid;
    },
    get state() {
      return ownerState;
    },
    get validityData() {
      return outerField.validityData;
    },
    get validationMode() {
      return outerField.validationMode;
    },
    get shouldValidateOnChange() {
      return outerField.shouldValidateOnChange;
    },
    validation: passiveValidation,
    focusOwnerRef: { current: undefined },
    setTouched: NOOP,
    setDirty: NOOP,
    setFilled: NOOP,
    setFocused: NOOP,
    registerFieldControl: NOOP,
  });

  setLabelableContext({
    get controlId() {
      return undefined;
    },
    registerControlId: NOOP,
    resetControlId: NOOP,
    get labelId() {
      return outerLabelable.labelId;
    },
    setLabelId: outerLabelable.setLabelId,
    get messageIds() {
      return outerLabelable.messageIds;
    },
    setMessageIds: outerLabelable.setMessageIds,
    getDescriptionProps: outerLabelable.getDescriptionProps,
  });

  setFormContext({
    get errors() {
      return outerForm.errors;
    },
    get submitCount() {
      return outerForm.submitCount;
    },
    get validationMode() {
      return outerForm.validationMode;
    },
    get elementRef() {
      return outerForm.elementRef;
    },
    clearErrors(targetName) {
      if (targetName === ownerName) {
        return;
      }
      outerForm.clearErrors(targetName);
    },
    registerField: outerForm.registerField,
    getFormValues: outerForm.getFormValues,
  });
</script>

{@render children()}
