<script lang="ts">
  import { Autocomplete } from '../index.js';

  let {
    scenario = 'items-click',
    onItemClick,
  }: {
    scenario?: 'items-click' | 'items-enter' | 'static-reopen';
    onItemClick?: (event: MouseEvent) => void;
  } = $props();
</script>

{#if scenario === 'items-click'}
  <Autocomplete.Root items={['apple', 'banana']} openOnInputClick>
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry} onclick={onItemClick}>
                {entry}
              </Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'items-enter'}
  <Autocomplete.Root items={['one', 'two']} openOnInputClick>
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            {#snippet item(entry: string)}
              <Autocomplete.Item value={entry} onclick={onItemClick}>
                {entry}
              </Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if scenario === 'static-reopen'}
  <Autocomplete.Root openOnInputClick>
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.List>
            <Autocomplete.Item value="apple">apple</Autocomplete.Item>
            <Autocomplete.Item value="banana">banana</Autocomplete.Item>
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{/if}
