<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'outside',
  }: {
    mode?: 'outside' | 'inside' | 'touch' | 'initial-focus-false' | 'final-focus';
  } = $props();

  let finalBtn = $state<HTMLButtonElement | null>(null);
</script>

{#if mode === 'inside'}
  <Combobox.Root defaultOpen items={['Apple']}>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'touch'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.Input data-testid="input" />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'initial-focus-false'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup initialFocus={false}>
          <Combobox.Input data-testid="input" />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'final-focus'}
  <div>
    <button bind:this={finalBtn} type="button">final focus</button>
    <Combobox.Root defaultOpen>
      <Combobox.Input />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup finalFocus={finalBtn}>
            <Combobox.List>
              <Combobox.Item value="a">a</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else}
  <Combobox.Root defaultOpen items={['Apple']}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" />
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
