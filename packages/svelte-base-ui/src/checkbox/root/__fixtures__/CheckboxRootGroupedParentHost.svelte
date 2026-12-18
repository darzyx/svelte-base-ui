<script lang="ts">
  import { Checkbox } from '../../index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';

  const allValues = ['a', 'b', 'c'];

  interface Props {
    disabledValue?: string;
  }

  let { disabledValue }: Props = $props();

  let value = $state<string[]>([]);
  let indeterminate = $state(false);
</script>

<div>
  <button type="button" onclick={() => (indeterminate = true)}>force</button>
  <button type="button" onclick={() => (indeterminate = false)}>unforce</button>
  <CheckboxGroup {value} onValueChange={(next) => (value = next)} {allValues}>
    <Checkbox.Root parent {indeterminate} data-testid="parent" />
    {#each allValues as v (v)}
      <Checkbox.Root value={v} disabled={v === disabledValue} data-testid={v} />
    {/each}
  </CheckboxGroup>
</div>
