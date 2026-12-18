<script lang="ts">
  import { ListboxPreview as Listbox } from '../index.js';

  let {
    showLabel = true,
    overrideAriaHidden = false,
  }: {
    showLabel?: boolean;
    overrideAriaHidden?: boolean;
  } = $props();
</script>

<Listbox.Root>
  <Listbox.List>
    <Listbox.Group>
      {#if showLabel}
        {#if overrideAriaHidden}
          <Listbox.GroupLabel aria-hidden={undefined}>Fruits</Listbox.GroupLabel>
        {:else}
          <Listbox.GroupLabel>Fruits</Listbox.GroupLabel>
        {/if}
      {/if}
      <Listbox.Item value="apple">Apple</Listbox.Item>
    </Listbox.Group>
  </Listbox.List>
</Listbox.Root>
