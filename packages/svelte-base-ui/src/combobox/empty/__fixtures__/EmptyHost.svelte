<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    items = [],
    defaultInputValue,
    customRender = false,
  }: {
    items?: string[];
    defaultInputValue?: string;
    customRender?: boolean;
  } = $props();
</script>

<Combobox.Root {items} {defaultInputValue} defaultOpen>
  <Combobox.Input />
  <Combobox.Portal>
    <Combobox.Positioner>
      <Combobox.Popup>
        {#if customRender}
          <Combobox.Empty>
            {#snippet render(props)}
              <p {...props} data-testid="custom-empty">No results</p>
            {/snippet}
          </Combobox.Empty>
        {:else}
          <Combobox.Empty data-testid="empty">No results</Combobox.Empty>
        {/if}
        <Combobox.List>
          {#snippet item(entry: string)}
            <Combobox.Item value={entry}>{entry}</Combobox.Item>
          {/snippet}
        </Combobox.List>
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
</Combobox.Root>
