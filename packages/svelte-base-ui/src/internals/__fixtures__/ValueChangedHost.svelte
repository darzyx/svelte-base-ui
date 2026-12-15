<script lang="ts">
  import { useValueChanged } from '../useValueChanged.svelte.js';

  interface Props {
    value: number;
    onChange: (prev: number) => void;
  }

  let { value, onChange }: Props = $props();

  useValueChanged(
    () => value,
    (prev) => onChange(prev),
  );
</script>
