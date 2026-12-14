<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Field } from '../../../field/index.js';

  let {
    mode = 'padding',
    openOnInputClick = true,
    readOnly = false,
    onOpenChange,
  }: {
    mode?: 'padding' | 'chips' | 'field-disabled' | 'role';
    openOnInputClick?: boolean;
    readOnly?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
  } = $props();
</script>

{#if mode === 'padding'}
  <Combobox.Root items={['a', 'b']}>
    <Combobox.InputGroup style="padding: 10px">
      <span data-testid="pad">padding</span>
      <Combobox.Input />
      <Combobox.Trigger>Open</Combobox.Trigger>
    </Combobox.InputGroup>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'chips'}
  <Combobox.Root
    items={['a', 'b']}
    multiple
    {openOnInputClick}
    {readOnly}
    defaultValue={['a']}
    {onOpenChange}
  >
    <Combobox.InputGroup data-testid="group" style="padding: 10px">
      <Combobox.Chips>
        <Combobox.Chip data-testid="chip">a</Combobox.Chip>
        <Combobox.Input data-testid="input" />
      </Combobox.Chips>
    </Combobox.InputGroup>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'field-disabled'}
  <Field.Root disabled>
    <Combobox.Root items={['a', 'b']} multiple defaultValue={['a']}>
      <Combobox.InputGroup data-testid="group" style="padding: 10px">
        <Combobox.Chips>
          <Combobox.Chip>a</Combobox.Chip>
          <Combobox.Input data-testid="input" />
        </Combobox.Chips>
      </Combobox.InputGroup>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="a">a</Combobox.Item>
              <Combobox.Item value="b">b</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </Field.Root>
{:else if mode === 'role'}
  <Combobox.Root items={['a']}>
    <Combobox.InputGroup />
  </Combobox.Root>
{/if}
