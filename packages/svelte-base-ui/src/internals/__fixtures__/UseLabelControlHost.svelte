<script lang="ts">
  import { Select } from '../../select/index.js';
  import { Combobox } from '../../combobox/index.js';
  import { Field } from '../../field/index.js';

  interface Props {
    labelType: 'Select.Label' | 'Combobox.Label' | 'Field.Label';
  }

  let { labelType }: Props = $props();
</script>

{#if labelType === 'Combobox.Label'}
  <Field.Root name="country">
    <Combobox.Root>
      <Combobox.Label>Country</Combobox.Label>
      <Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Input aria-label="Search countries" />
            <Combobox.List>
              <Combobox.Item value="fr">France</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else}
  <Field.Root name="country">
    {#if labelType === 'Field.Label'}
      <Field.Label nativeLabel={false}>
        {#snippet render(props)}
          <div {...props}>Country</div>
        {/snippet}
      </Field.Label>
    {/if}
    <Select.Root>
      {#if labelType === 'Select.Label'}
        <Select.Label>Country</Select.Label>
      {/if}
      <Select.Trigger id="country">Choose a country</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <Select.Item value="fr">
                <Select.ItemText>France</Select.ItemText>
              </Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{/if}
