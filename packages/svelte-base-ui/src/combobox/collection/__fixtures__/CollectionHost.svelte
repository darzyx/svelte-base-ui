<script lang="ts">
  import { Combobox } from '../../index.js';

  let { mode }: { mode: 'filtered' | 'empty-group' } = $props();
</script>

{#if mode === 'filtered'}
  <Combobox.Root items={['alpha', 'beta', 'alpine']} defaultOpen>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Collection>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry} data-testid={`item-${entry}`}>
                  {entry}
                </Combobox.Item>
              {/snippet}
            </Combobox.Collection>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'empty-group'}
  <Combobox.Root defaultOpen>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group data-testid="group">
              <Combobox.Collection>
                {#snippet item(entry: string)}
                  <span>{entry}</span>
                {/snippet}
              </Combobox.Collection>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
