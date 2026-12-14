<script lang="ts">
  import { Input } from '../index.js';
  import { Field } from '../../field/index.js';

  let {
    defaultValue = '',
    onValueChange,
  }: {
    defaultValue?: string;
    onValueChange?: (val: string, details: any) => void;
  } = $props();
</script>

<Field.Root>
  <Input {defaultValue} {onValueChange} data-testid="inp" />
</Field.Root>
