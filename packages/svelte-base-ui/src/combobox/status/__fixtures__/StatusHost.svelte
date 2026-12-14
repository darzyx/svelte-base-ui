<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    defaultOpen = false,
    text = '',
    customRender = false,
  }: {
    defaultOpen?: boolean;
    text?: string;
    customRender?: boolean;
  } = $props();
</script>

<Combobox.Root {defaultOpen}>
  <Combobox.Input data-testid="input" />
  <Combobox.Portal>
    <Combobox.Positioner>
      <Combobox.Popup>
        {#if customRender}
          <Combobox.Status>
            {#snippet render(props)}
              <p {...props} data-testid="custom-status">{text}</p>
            {/snippet}
          </Combobox.Status>
        {:else}
          <Combobox.Status data-testid="status">{text}</Combobox.Status>
        {/if}
        <Combobox.List>
          <Combobox.Item value="a">a</Combobox.Item>
        </Combobox.List>
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
</Combobox.Root>
