<script lang="ts">
  import { useFieldRootContext } from '../../../internals/field-root-context/index.js';

  let {
    onCommit,
  }: {
    onCommit: (commit: (value: unknown) => Promise<void> | void) => void;
  } = $props();

  const field = useFieldRootContext();
  $effect.pre(() => {
    onCommit(field.validation.commit);
  });
</script>
