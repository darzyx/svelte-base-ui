<script lang="ts">
  import { ListboxPreview as Listbox } from '../index.js';

  let { keepMounted = false }: { keepMounted?: boolean } = $props();
</script>

<Listbox.Root defaultValue="a">
  <Listbox.List>
    <Listbox.Item value="a">
      a
      <Listbox.ItemIndicator {keepMounted} data-testid="indicator-a" />
    </Listbox.Item>
    <Listbox.Item value="b">
      b
      <Listbox.ItemIndicator {keepMounted} data-testid="indicator-b" />
    </Listbox.Item>
  </Listbox.List>
</Listbox.Root>
