<script lang="ts">
  import { ListboxPreview as Listbox } from '../index.js';

  let {
    mode = 'single',
  }: {
    mode?: 'single' | 'multiple' | 'disabled' | 'horizontal';
  } = $props();
</script>

{#if mode === 'single'}
  <Listbox.Root defaultValue="apple">
    <Listbox.Label>Fruits</Listbox.Label>
    <Listbox.List>
      <Listbox.Group>
        <Listbox.GroupLabel>Orchard</Listbox.GroupLabel>
        <Listbox.Item value="apple">
          <Listbox.ItemIndicator />
          Apple
        </Listbox.Item>
        <Listbox.Item value="banana">
          <Listbox.ItemIndicator keepMounted />
          Banana
        </Listbox.Item>
      </Listbox.Group>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'multiple'}
  <Listbox.Root multiple defaultValue={['apple', 'cherry']}>
    <Listbox.Label>Fruits</Listbox.Label>
    <Listbox.List>
      <Listbox.Item value="apple">Apple</Listbox.Item>
      <Listbox.Item value="banana">Banana</Listbox.Item>
      <Listbox.Item value="cherry">Cherry</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'disabled'}
  <Listbox.Root disabled defaultValue="apple">
    <Listbox.List>
      <Listbox.Item value="apple">Apple</Listbox.Item>
      <Listbox.Item value="banana">Banana</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'horizontal'}
  <Listbox.Root orientation="horizontal" multiple="opt-in" defaultValue={['a']}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{/if}
