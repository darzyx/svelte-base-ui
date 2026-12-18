<script lang="ts">
  import { Select } from '../index.js';

  let {
    scenario = 'input-missing',
  }: {
    scenario?:
      | 'input-missing'
      | 'clear-missing'
      | 'empty-missing'
      | 'input-in-plain-select'
      | 'clear-a11y'
      | 'ssr-full';
  } = $props();
</script>

{#if scenario === 'input-missing'}
  <Select.Input />
{:else if scenario === 'clear-missing'}
  <Select.Clear />
{:else if scenario === 'empty-missing'}
  <Select.Empty />
{:else if scenario === 'input-in-plain-select'}
  <Select.Root open>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Input aria-label="Filter" />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'clear-a11y'}
  <Select.FilterProvider defaultValue="query">
    <Select.Root open>
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.Clear aria-label="Clear filter" />
            <Select.List>
              <Select.Item value="a">Alpha</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'ssr-full'}
  <Select.FilterProvider>
    <Select.Root>
      <Select.Label>Country</Select.Label>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.Clear aria-label="Clear filter" />
            <Select.Empty>No matches</Select.Empty>
            <Select.List>
              <Select.Item value="au">Australia</Select.Item>
              <Select.Item value="fr">France</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{/if}
