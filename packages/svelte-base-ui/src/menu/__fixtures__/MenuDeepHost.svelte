<script lang="ts">
  import { Menu } from '../index.js';

  let {
    defaultOpen = false,
    orientation = 'vertical',
    loopFocus = true,
    closeParentOnEsc = true,
    checkboxCloseOnClick = false,
    onCheckboxChange,
    onRadioChange,
    onLinkClick,
    onSubSelect,
    filterable = false,
  }: {
    defaultOpen?: boolean;
    orientation?: 'vertical' | 'horizontal';
    loopFocus?: boolean;
    closeParentOnEsc?: boolean;
    checkboxCloseOnClick?: boolean;
    onCheckboxChange?: (checked: boolean, details: any) => void;
    onRadioChange?: (value: any, details: any) => void;
    onLinkClick?: () => void;
    onSubSelect?: (item: string) => void;
    filterable?: boolean;
  } = $props();

  const filterItems = ['Cut', 'Copy', 'Paste', 'Duplicate'];
</script>

{#if filterable}
  <Menu.FilterProvider>
    <Menu.Root {defaultOpen}>
      <Menu.Trigger data-testid="f-trigger">Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup data-testid="f-popup">
            <Menu.Input data-testid="f-input" />
            <Menu.Clear data-testid="f-clear">Clear</Menu.Clear>
            <Menu.List data-testid="f-list">
              {#each filterItems as entry (entry)}
                <Menu.Item label={entry} data-testid={`f-item-${entry}`}>{entry}</Menu.Item>
              {/each}
            </Menu.List>
            <Menu.Empty data-testid="f-empty">No actions</Menu.Empty>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Menu.FilterProvider>
{:else}
  <Menu.Root {defaultOpen} {orientation} {loopFocus}>
    <Menu.Trigger data-testid="m-trigger">Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="m-popup">
          <Menu.Item data-testid="m-apple">Apple</Menu.Item>
          <Menu.Item data-testid="m-banana">Banana</Menu.Item>
          <Menu.CheckboxItem
            defaultChecked={false}
            closeOnClick={checkboxCloseOnClick}
            onCheckedChange={onCheckboxChange}
            data-testid="m-check"
          >
            <Menu.CheckboxItemIndicator data-testid="m-check-ind">✓</Menu.CheckboxItemIndicator>
            Show Grid
          </Menu.CheckboxItem>
          <Menu.RadioGroup defaultValue="asc" onValueChange={onRadioChange} data-testid="m-rg">
            <Menu.RadioItem value="asc" closeOnClick={false} data-testid="m-radio-asc">
              <Menu.RadioItemIndicator data-testid="m-radio-asc-ind">●</Menu.RadioItemIndicator>
              Ascending
            </Menu.RadioItem>
            <Menu.RadioItem value="desc" closeOnClick={false} data-testid="m-radio-desc">
              <Menu.RadioItemIndicator data-testid="m-radio-desc-ind">●</Menu.RadioItemIndicator>
              Descending
            </Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.LinkItem
            href="#docs"
            onclick={(e) => {
              e.preventDefault();
              onLinkClick?.();
            }}
            data-testid="m-link"
          >
            Docs
          </Menu.LinkItem>
          <Menu.SubmenuRoot {closeParentOnEsc}>
            <Menu.SubmenuTrigger data-testid="m-sub-trigger">More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup data-testid="m-sub-popup">
                  <Menu.Item data-testid="m-sub-1" onclick={() => onSubSelect?.('sub-1')}>
                    Sub One
                  </Menu.Item>
                  <Menu.Item data-testid="m-sub-2" onclick={() => onSubSelect?.('sub-2')}>
                    Sub Two
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
