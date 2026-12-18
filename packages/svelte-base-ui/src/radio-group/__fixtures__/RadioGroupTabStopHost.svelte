<script lang="ts">
  import { RadioGroup } from '../index.js';
  import { Radio } from '../../radio/index.js';

  interface Props {
    scenario:
      | 'disabled-not-tab-stop'
      | 'disabled-tabindex-override'
      | 'controlled-value'
      | 'dynamic-options'
      | 'hidden-input-size';
    value?: string;
    options?: string[];
  }

  let { scenario, value = 'a', options = ['a', 'c'] }: Props = $props();
</script>

{#if scenario === 'disabled-not-tab-stop'}
  <div>
    <button type="button">Before</button>
    <RadioGroup disabled>
      <Radio.Root value="a" data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
    </RadioGroup>
    <button type="button">After</button>
  </div>
{:else if scenario === 'disabled-tabindex-override'}
  <RadioGroup disabled>
    <Radio.Root value="a" tabindex={0} data-testid="a" />
  </RadioGroup>
{:else if scenario === 'controlled-value'}
  <RadioGroup {value}>
    <Radio.Root value="a">A</Radio.Root>
    <Radio.Root value="b">B</Radio.Root>
  </RadioGroup>
{:else if scenario === 'dynamic-options'}
  <RadioGroup {value}>
    {#each options as option (option)}
      <Radio.Root value={option} data-testid={option} />
    {/each}
  </RadioGroup>
{:else if scenario === 'hidden-input-size'}
  <RadioGroup required>
    <Radio.Root value="a" />
  </RadioGroup>
{/if}
