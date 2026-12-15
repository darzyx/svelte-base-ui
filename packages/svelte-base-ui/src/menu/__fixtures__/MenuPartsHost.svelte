<script lang="ts">
  import { Menu } from '../index.js';
  import type {
    MenuCheckboxItemChangeEventDetails,
    MenuRadioGroupChangeEventDetails,
  } from '../types.js';

  let {
    scenario,
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    openOnHover = false,
    delay = 100,
    checked = $bindable<boolean | undefined>(),
    defaultChecked,
    radioValue = $bindable<any>(),
    defaultRadioValue,
    disabled = false,
    groupDisabled = false,
    closeOnClick,
    keepMounted = false,
    showLabel = true,
    showLabel2 = false,
    labelId,
    labelAriaHidden,
    labelText = 'Test group',
    itemLabel,
    onItemClick,
    onItemMouseDown,
    onItemKeyDown,
    onCheckedChange,
    onValueChange,
    onOpenChange,
    onIndicatorRender,
    indicatorAnimation = false,
  }: {
    scenario: string;
    open?: boolean | undefined;
    defaultOpen?: boolean;
    openOnHover?: boolean;
    delay?: number;
    checked?: boolean | undefined;
    defaultChecked?: boolean | undefined;
    radioValue?: any;
    defaultRadioValue?: any;
    disabled?: boolean;
    groupDisabled?: boolean;
    closeOnClick?: boolean | undefined;
    keepMounted?: boolean;
    showLabel?: boolean;
    showLabel2?: boolean;
    labelId?: string | undefined;
    labelAriaHidden?: 'true' | 'false' | undefined;
    labelText?: string;
    itemLabel?: string | undefined;
    onItemClick?: (event: any) => void;
    onItemMouseDown?: (event: any) => void;
    onItemKeyDown?: (event: KeyboardEvent) => void;
    onCheckedChange?: (checked: boolean, details: MenuCheckboxItemChangeEventDetails) => void;
    onValueChange?: (value: any, details: MenuRadioGroupChangeEventDetails) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    onIndicatorRender?: (state: any) => void;
    indicatorAnimation?: boolean;
  } = $props();

  let navigatedPath = $state('/');
</script>

{#if scenario === 'backdrop-hover'}
  <Menu.Root {defaultOpen} {onOpenChange}>
    <Menu.Trigger {openOnHover} {delay}>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Backdrop data-testid="backdrop" />
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'backdrop-no-trigger'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Backdrop data-testid="backdrop" />
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'group-basic'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Group>
            <Menu.Item>Item 1</Menu.Item>
          </Menu.Group>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'group-label-in-group'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Group>
            {#if showLabel}
              <Menu.GroupLabel id={labelId} aria-hidden={labelAriaHidden}>
                {labelText}
              </Menu.GroupLabel>
            {/if}
            {#if showLabel2}
              <Menu.GroupLabel>Second label</Menu.GroupLabel>
            {/if}
            <Menu.Item>Item 1</Menu.Item>
          </Menu.Group>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'group-label-in-radio-group'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup>
            {#if showLabel}
              <Menu.GroupLabel id={labelId}>{labelText}</Menu.GroupLabel>
            {/if}
            <Menu.RadioItem value="1">Item 1</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'group-label-outside'}
  <Menu.GroupLabel>Orphan</Menu.GroupLabel>
{:else if scenario === 'group-label-in-root-only'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.GroupLabel>Orphan</Menu.GroupLabel>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-basic'}
  <Menu.Root bind:open {defaultOpen} {onOpenChange}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item
            label={itemLabel}
            {disabled}
            {closeOnClick}
            onclick={onItemClick}
            onmousedown={onItemMouseDown}
            onkeydown={onItemKeyDown}
          >
            Item 1
          </Menu.Item>
          <Menu.Item>Item 2</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-typeahead'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
          <Menu.Item label="Custom">Item 2</Menu.Item>
          <Menu.Item>Item 3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-typeahead-space'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item onclick={onItemClick}>Save</Menu.Item>
          <Menu.Item onclick={onItemClick}>Save As</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-disabled-focusable'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>Item 1</Menu.Item>
          <Menu.Item disabled onclick={onItemClick}>Item 2</Menu.Item>
          <Menu.Item>Item 3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-native-button'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item nativeButton {disabled} onclick={onItemClick}>
            {#snippet render(props)}
              <button {...props}>Native Item</button>
            {/snippet}
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'link-item-router'}
  <div>
    <div data-testid="path">{navigatedPath}</div>
    <Menu.Root {defaultOpen}>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.LinkItem
              href="/about"
              {closeOnClick}
              onclick={(e: MouseEvent) => {
                e.preventDefault();
                navigatedPath = '/about';
              }}
            >
              About
            </Menu.LinkItem>
            <Menu.LinkItem
              href="/save-as"
              {closeOnClick}
              onclick={(e: MouseEvent) => {
                e.preventDefault();
                navigatedPath = '/save-as';
              }}
            >
              Save As
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{:else if scenario === 'checkbox-item'}
  <Menu.Root bind:open {defaultOpen} {onOpenChange}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.CheckboxItem
            bind:checked
            {defaultChecked}
            {onCheckedChange}
            {disabled}
            {closeOnClick}
            label={itemLabel}
            onclick={onItemClick}
          >
            Item 1
          </Menu.CheckboxItem>
          <Menu.CheckboxItem>Save As</Menu.CheckboxItem>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'checkbox-item-typeahead-space'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.CheckboxItem {onCheckedChange}>Save</Menu.CheckboxItem>
          <Menu.CheckboxItem {onCheckedChange}>Save As</Menu.CheckboxItem>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'checkbox-indicator'}
  {#if indicatorAnimation}
    <style>
      @keyframes test-anim {
        to {
          opacity: 0;
        }
      }
      .indicator-anim-ending[data-ending-style] {
        animation: test-anim 100ms;
      }
      .indicator-trans-ending {
        transition: opacity 100ms;
      }
      .indicator-trans-ending[data-ending-style] {
        opacity: 0;
      }
    </style>
  {/if}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.CheckboxItem bind:checked {defaultChecked}>
            <Menu.CheckboxItemIndicator
              {keepMounted}
              data-testid="indicator"
              class={(state) => {
                onIndicatorRender?.(state);
                return labelText;
              }}
            />
            Item
          </Menu.CheckboxItem>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'radio-group-basic'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup
            bind:value={radioValue}
            defaultValue={defaultRadioValue}
            {onValueChange}
            disabled={groupDisabled}
          >
            <Menu.RadioItem value="1" {disabled} {closeOnClick} onclick={onItemClick}>
              Item 1
            </Menu.RadioItem>
            <Menu.RadioItem value="2" {closeOnClick}>Item 2</Menu.RadioItem>
            <Menu.RadioItem value="3" {closeOnClick}>Save As</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'radio-item-trigger'}
  <Menu.Root bind:open {defaultOpen} {onOpenChange}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup
            bind:value={radioValue}
            defaultValue={defaultRadioValue}
            {onValueChange}
            disabled={groupDisabled}
          >
            <Menu.RadioItem value="1" {disabled} {closeOnClick} onclick={onItemClick}>
              Item 1
            </Menu.RadioItem>
            <Menu.RadioItem value="2" {closeOnClick}>Item 2</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'radio-item-typeahead-space'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup {onValueChange}>
            <Menu.RadioItem value="save">Save</Menu.RadioItem>
            <Menu.RadioItem value="save-as">Save As</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'radio-indicator'}
  {#if indicatorAnimation}
    <style>
      @keyframes test-radio-anim {
        to {
          opacity: 0;
        }
      }
      .indicator-anim-ending[data-ending-style] {
        animation: test-radio-anim 100ms;
      }
      .indicator-trans-ending {
        transition: opacity 100ms;
      }
      .indicator-trans-ending[data-ending-style] {
        opacity: 0;
      }
    </style>
  {/if}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup bind:value={radioValue} defaultValue={defaultRadioValue}>
            <Menu.RadioItem value="a">
              <Menu.RadioItemIndicator
                {keepMounted}
                data-testid="indicator"
                class={(state) => {
                  onIndicatorRender?.(state);
                  return labelText;
                }}
              />
              Item A
            </Menu.RadioItem>
            <Menu.RadioItem value="b">Item B</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'item-outside'}
  <Menu.Item>Orphan item</Menu.Item>
{:else if scenario === 'item-natively-disabled-nav'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item>1</Menu.Item>
          <Menu.Item nativeButton>
            {#snippet render(props)}
              <button {...props} type="button" disabled>2</button>
            {/snippet}
          </Menu.Item>
          <Menu.Item>3</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'checkbox-item-keep-mounted'}
  <Menu.Root modal={false}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal keepMounted>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.CheckboxItem>Item</Menu.CheckboxItem>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'radio-item-keep-mounted'}
  <Menu.Root modal={false}>
    <Menu.Trigger>Open</Menu.Trigger>
    <Menu.Portal keepMounted>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup defaultValue={0}>
            <Menu.RadioItem value={1}>Item</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'link-item-open-router'}
  <div>
    <div data-testid="location">{navigatedPath}</div>
    {#if navigatedPath === '/'}
      <div>page one</div>
    {:else if navigatedPath === '/two'}
      <div>page two</div>
    {/if}
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.LinkItem
              href="/"
              closeOnClick={false}
              onclick={(e) => {
                e.preventDefault();
                navigatedPath = '/';
              }}
            >
              link 1
            </Menu.LinkItem>
            <Menu.LinkItem
              href="/two"
              closeOnClick={false}
              onclick={(e) => {
                e.preventDefault();
                navigatedPath = '/two';
              }}
            >
              link 2
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{:else if scenario === 'link-item-typeahead-space'}
  <div>
    <div data-testid="location">{navigatedPath}</div>
    <Menu.Root open>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.LinkItem
              href="/"
              closeOnClick={false}
              onclick={(e) => {
                e.preventDefault();
                navigatedPath = '/';
              }}
            >
              Item One
            </Menu.LinkItem>
            <Menu.LinkItem
              href="/two"
              closeOnClick={false}
              onclick={(e) => {
                e.preventDefault();
                navigatedPath = '/two';
              }}
            >
              Item Two
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </div>
{/if}
