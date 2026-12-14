<script lang="ts">
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import type { FieldValidityProps, FieldValidityState } from '../types.js';

  let { children }: FieldValidityProps = $props();
  const field = useFieldRootContext();

  const combinedValidity = $derived({
    ...field.validityData.state,
    valid: !field.invalid && field.validityData.state.valid,
  });

  const isInvalid = $derived(combinedValidity.valid === false);
  const transition = createTransitionStatus(() => isInvalid);

  const fieldValidityState = $derived<FieldValidityState>({
    error: field.validityData.error,
    errors: field.validityData.errors,
    value: field.validityData.value,
    initialValue: field.validityData.initialValue,
    validity: combinedValidity,
    transitionStatus: transition.transitionStatus,
  });
</script>

{@render children(fieldValidityState)}
