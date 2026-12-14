<script lang="ts">
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import type { FieldValidityProps } from '../types.js';

  let { children }: FieldValidityProps = $props();
  const field = useFieldRootContext();
</script>

{@render children(field.validityData)}
