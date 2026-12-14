<script lang="ts">
  import { Autocomplete } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';
  import { Input } from '../../input/index.js';

  let {
    scenario = 'inline',
    defaultValue,
  }: {
    scenario?: 'inline' | 'outside-input-group' | 'popup-input';
    defaultValue?: string;
  } = $props();
</script>

{#if scenario === 'inline'}
  <Form>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']} inline>
        <Autocomplete.Input data-testid="input" />
        <Autocomplete.List>
          {#snippet item(entry: string)}
            <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
          {/snippet}
        </Autocomplete.List>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'outside-input-group'}
  <Form>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']}>
        <Autocomplete.InputGroup>
          <Autocomplete.Input data-testid="input" />
          <Autocomplete.Trigger>Open</Autocomplete.Trigger>
        </Autocomplete.InputGroup>
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.List>
                {#snippet item(entry: string)}
                  <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
                {/snippet}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'popup-input'}
  <Form>
    <Field.Root name="search">
      <Autocomplete.Root items={['alpha', 'alpine']} {defaultValue}>
        <Autocomplete.Trigger>
          <Autocomplete.Value />
        </Autocomplete.Trigger>
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup>
              <Autocomplete.Input>
                {#snippet render(props)}
                  <Input {...props} data-testid="input" />
                {/snippet}
              </Autocomplete.Input>
              <Autocomplete.List>
                {#snippet item(entry: string)}
                  <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
                {/snippet}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{/if}
