<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Autocomplete } from '../../../autocomplete/index.js';

  let {
    mode = 'single',
    defaultValue,
    defaultOpen = false,
    disabled = false,
    readOnly = false,
    keepMounted = false,
    onTransitionEnd,
  }: Record<string, any> = $props();
</script>

{#if mode === 'autocomplete'}
  <Autocomplete.Root defaultValue="apple">
    <Autocomplete.Input />
    <Autocomplete.Clear data-testid="clear" />
  </Autocomplete.Root>
{:else if mode === 'multiple'}
  <Combobox.Root multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val as item (item)}
            <Combobox.Chip>{item}</Combobox.Chip>
          {/each}
        {/snippet}
      </Combobox.Value>
      <Combobox.Input />
    </Combobox.Chips>
    <Combobox.Clear data-testid="clear" />
  </Combobox.Root>
{:else if mode === 'outside-popup-input'}
  <Combobox.Root items={['a', 'b']} defaultValue="a">
    <Combobox.Trigger>
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Clear data-testid="clear" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'inside-popup-keep-mounted'}
  <Combobox.Root defaultValue="a">
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value placeholder="None" />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner data-testid="positioner">
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.Clear
            keepMounted
            data-testid="clear"
            class={(state) => (state.visible ? 'visible' : 'hidden')}
          />
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'animate-enter'}
  <Combobox.Root>
    <Combobox.Input data-testid="input" />
    <Combobox.Clear
      class="animation-test-indicator"
      data-testid="clear"
      ontransitionend={onTransitionEnd}
    />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'animate-exit'}
  <Combobox.Root defaultValue="a">
    <Combobox.Input data-testid="input" />
    <Combobox.Clear
      class="animation-test-indicator"
      data-testid="clear"
      keepMounted
      ontransitionend={onTransitionEnd}
    />
  </Combobox.Root>
{:else}
  <Combobox.Root {defaultValue} {defaultOpen} {disabled} {readOnly}>
    <Combobox.Input data-testid="input" />
    <Combobox.Clear {keepMounted} data-testid="clear" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
