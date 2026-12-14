<script lang="ts">
  import { Combobox } from '../../combobox/index.js';
  import { Menu } from '../../menu/index.js';
  import { Select } from '../../select/index.js';

  let { kind }: { kind: 'menu' | 'menu-variants' | 'select' | 'combobox' } = $props();
</script>

{#if kind === 'menu'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.Item data-testid="item-0">One</Menu.Item>
          <Menu.Item data-testid="item-1">Two</Menu.Item>
          <Menu.Item data-testid="item-2">Three</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if kind === 'menu-variants'}
  <Menu.Root>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.Item data-testid="item-0">One</Menu.Item>
          <Menu.CheckboxItem data-testid="checkbox-item">Check</Menu.CheckboxItem>
          <Menu.RadioGroup>
            <Menu.RadioItem value="a" data-testid="radio-item">Radio</Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.LinkItem href="#link" data-testid="link-item">Link</Menu.LinkItem>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Nested</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if kind === 'select'}
  <Select.Root>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup data-testid="popup">
          <Select.Item value="one" data-testid="item-0">One</Select.Item>
          <Select.Item value="two" data-testid="item-1">Two</Select.Item>
          <Select.Item value="three" data-testid="item-2">Three</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if kind === 'combobox'}
  <Combobox.Root items={['One', 'Two', 'Three']}>
    <Combobox.Input aria-label="Options" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(value, index)}
              <Combobox.Item {value} data-testid={`item-${index}`}>{value}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
