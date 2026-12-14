<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'controlled',
    value = 'b',
    keepMounted = false,
  }: {
    mode?: 'controlled' | 'uncontrolled-click';
    value?: string;
    keepMounted?: boolean;
  } = $props();
</script>

{#if mode === 'uncontrolled-click'}
  <Combobox.Root defaultOpen defaultValue="apple">
    <Combobox.Input />
    <Combobox.Portal keepMounted>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">
              apple
              <Combobox.ItemIndicator keepMounted data-testid="apple-indicator" />
            </Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else}
  <Combobox.Root {value} open>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">
              a
              <Combobox.ItemIndicator {keepMounted} data-testid="indicator" />
            </Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
