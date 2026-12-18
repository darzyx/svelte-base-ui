<script lang="ts">
  import { Field } from '../../field/index.js';
  import { ListboxPreview as Listbox } from '../index.js';

  let {
    mode = 'basic',
    labelled = true,
    disabled = false,
  }: {
    mode?: 'basic' | 'toggle' | 'customListId' | 'disabled' | 'customRenderId' | 'inField';
    labelled?: boolean;
    disabled?: boolean;
  } = $props();
</script>

{#if mode === 'basic'}
  <Listbox.Root>
    <Listbox.Label>Choose one</Listbox.Label>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'toggle'}
  <Listbox.Root>
    {#if labelled}
      <Listbox.Label>Choose one</Listbox.Label>
    {/if}
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'customListId'}
  <Listbox.Root>
    <Listbox.Label>Artists</Listbox.Label>
    <Listbox.List id="artists">
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'disabled'}
  <Listbox.Root {disabled}>
    <Listbox.Label>Artists</Listbox.Label>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'customRenderId'}
  <Listbox.Root>
    <Listbox.Label>
      {#snippet render(props)}
        <h2 {...props} id="tracks-heading">Tracks</h2>
      {/snippet}
    </Listbox.Label>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'inField'}
  <Field.Root>
    <Field.Label>Name</Field.Label>
    <Field.Control />
    <Listbox.Root>
      <Listbox.Label>Fonts</Listbox.Label>
      <Listbox.List>
        <Listbox.Item value="a">a</Listbox.Item>
      </Listbox.List>
    </Listbox.Root>
  </Field.Root>
{/if}
