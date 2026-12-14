<script lang="ts">
  import { Toolbar } from '../../index.js';
  import { Switch } from '../../../switch/index.js';
  import { Menu } from '../../../menu/index.js';
  import { Select } from '../../../select/index.js';
  import { Dialog } from '../../../dialog/index.js';
  import { AlertDialog } from '../../../alert-dialog/index.js';
  import { Popover } from '../../../popover/index.js';
  import { Toggle } from '../../../toggle/index.js';
  import { ToggleGroup } from '../../../toggle-group/index.js';
  import { mergeProps } from '../../../merge-props/index.js';

  interface Props {
    scenario:
      | 'custom-span'
      | 'disabled'
      | 'disabled-non-focusable'
      | 'disabled-hover'
      | 'switch-render'
      | 'switch-interact'
      | 'switch-disabled'
      | 'menu-render'
      | 'menu-interact'
      | 'menu-disabled'
      | 'select-render'
      | 'select-interact'
      | 'select-disabled'
      | 'dialog-render'
      | 'dialog-interact'
      | 'dialog-disabled'
      | 'dialog-keydown-escape'
      | 'alert-dialog-interact'
      | 'alert-dialog-keydown-escape'
      | 'popover-render'
      | 'popover-interact'
      | 'popover-disabled'
      | 'toggle-render'
      | 'toggle-interact'
      | 'toggle-disabled'
      | 'toggle-direct'
      | 'toggle-direct-disabled'
      | 'toggle-direct-multiple'
      | 'toggle-direct-controlled'
      | 'toggle-direct-group-disabled'
      | 'toggle-direct-runtime-disabled';
    twoDisabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    onRenderClick?: (event: MouseEvent) => void;
    onCaptureClick?: (event: MouseEvent) => void;
    onAncestorClick?: (event: MouseEvent) => void;
    onmousedown?: (event: MouseEvent) => void;
    onpointerdown?: (event: PointerEvent) => void;
    onkeydown?: (event: KeyboardEvent) => void;
    onmousemove?: (event: MouseEvent) => void;
    onCheckedChange?: (checked: boolean, details: any) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    onValueChange?: (value: any, details: any) => void;
    onPressedChange?: (pressed: boolean, details: any) => void;
  }

  let {
    scenario,
    twoDisabled = false,
    onclick,
    onRenderClick,
    onCaptureClick,
    onAncestorClick,
    onmousedown,
    onpointerdown,
    onkeydown,
    onmousemove,
    onCheckedChange,
    onOpenChange,
    onValueChange,
    onPressedChange,
  }: Props = $props();

  let controlledToggleValue = $state<readonly string[]>([]);
</script>

{#if scenario === 'custom-span'}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={onAncestorClick}>
    <Toolbar.Root>
      <Toolbar.Button nativeButton={false} {onclick}>
        {#snippet render(props)}
          <span
            {...mergeProps(props, {
              onclick: onRenderClick,
              onclickcapture: onCaptureClick,
            })}
          >
            Save
          </span>
        {/snippet}
      </Toolbar.Button>
    </Toolbar.Root>
  </div>
{:else if scenario === 'disabled'}
  <Toolbar.Root>
    <Toolbar.Button disabled {onclick} {onmousedown} {onpointerdown} {onkeydown} />
  </Toolbar.Root>
{:else if scenario === 'disabled-non-focusable'}
  <Toolbar.Root>
    <Toolbar.Button disabled focusableWhenDisabled={false} />
  </Toolbar.Root>
{:else if scenario === 'disabled-hover'}
  <Toolbar.Root>
    <Toolbar.Button
      disabled
      {onclick}
      {onmousemove}
      style="width: 100px; height: 40px;"
    >
      Hover
    </Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'switch-render'}
  <Toolbar.Root>
    <Toolbar.Button data-testid="button">
      {#snippet render(props)}
        <Switch.Root {...props} />
      {/snippet}
    </Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'switch-interact'}
  <Toolbar.Root>
    <Toolbar.Button {onclick}>
      {#snippet render(props)}
        <Switch.Root defaultChecked={false} {onCheckedChange} {...props} />
      {/snippet}
    </Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'switch-disabled'}
  <Toolbar.Root>
    <Toolbar.Button disabled {onclick}>
      {#snippet render(props)}
        <Switch.Root {onCheckedChange} {...props} />
      {/snippet}
    </Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'menu-render'}
  <Toolbar.Root>
    <Menu.Root>
      <Toolbar.Button data-testid="button">
        {#snippet render(props)}
          <Menu.Trigger {...props}>Toggle</Menu.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item data-testid="item-1">1</Menu.Item>
            <Menu.Item data-testid="item-2">2</Menu.Item>
            <Menu.Item data-testid="item-3">3</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Toolbar.Root>
{:else if scenario === 'menu-interact'}
  <Toolbar.Root>
    <Menu.Root {onOpenChange}>
      <Toolbar.Button data-testid="button" {onclick}>
        {#snippet render(props)}
          <Menu.Trigger {...props}>Toggle</Menu.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item data-testid="item-1">1</Menu.Item>
            <Menu.Item data-testid="item-2">2</Menu.Item>
            <Menu.Item data-testid="item-3">3</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Toolbar.Root>
{:else if scenario === 'menu-disabled'}
  <Toolbar.Root>
    <Menu.Root {onOpenChange}>
      <Toolbar.Button data-testid="button" disabled {onclick}>
        {#snippet render(props)}
          <Menu.Trigger {...props}>Toggle</Menu.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup>
            <Menu.Item data-testid="item-1">1</Menu.Item>
            <Menu.Item data-testid="item-2">2</Menu.Item>
            <Menu.Item data-testid="item-3">3</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </Toolbar.Root>
{:else if scenario === 'select-render'}
  <Toolbar.Root>
    <Select.Root defaultValue="a">
      <Toolbar.Button data-testid="button">
        {#snippet render(props)}
          <Select.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Toolbar.Root>
{:else if scenario === 'select-interact'}
  <Toolbar.Root>
    <Select.Root defaultValue="a" {onValueChange}>
      <Toolbar.Button data-testid="button">
        {#snippet render(props)}
          <Select.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup">
            <Select.Item value="a" data-testid="item-a">a</Select.Item>
            <Select.Item value="b" data-testid="item-b">b</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Toolbar.Root>
{:else if scenario === 'select-disabled'}
  <Toolbar.Root>
    <Select.Root defaultValue="a" {onValueChange} {onOpenChange}>
      <Toolbar.Button disabled>
        {#snippet render(props)}
          <Select.Trigger nativeButton={false} {...props} />
        {/snippet}
      </Toolbar.Button>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a" />
            <Select.Item value="b" />
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Toolbar.Root>
{:else if scenario === 'dialog-render'}
  <Toolbar.Root>
    <Dialog.Root modal={false}>
      <Toolbar.Button>
        {#snippet render(props)}
          <Dialog.Trigger data-testid="trigger" {...props} />
        {/snippet}
      </Toolbar.Button>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>title text</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Toolbar.Root>
{:else if scenario === 'dialog-interact'}
  <Toolbar.Root>
    <Dialog.Root modal={false} {onOpenChange}>
      <Toolbar.Button>
        {#snippet render(props)}
          <Dialog.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>title text</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Toolbar.Root>
{:else if scenario === 'dialog-disabled'}
  <Toolbar.Root>
    <Dialog.Root modal={false} {onOpenChange}>
      <Toolbar.Button disabled>
        {#snippet render(props)}
          <Dialog.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>title text</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Toolbar.Root>
{:else if scenario === 'dialog-keydown-escape'}
  <Toolbar.Root>
    <Dialog.Root modal={false}>
      <Toolbar.Button>
        {#snippet render(props)}
          <Dialog.Trigger {...props}>dialog</Dialog.Trigger>
        {/snippet}
      </Toolbar.Button>
      <Dialog.Portal>
        <Dialog.Popup />
      </Dialog.Portal>
    </Dialog.Root>
    <Toolbar.Button>empty</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'alert-dialog-interact'}
  <Toolbar.Root>
    <AlertDialog.Root {onOpenChange}>
      <Toolbar.Button>
        {#snippet render(props)}
          <AlertDialog.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>title text</AlertDialog.Title>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  </Toolbar.Root>
{:else if scenario === 'alert-dialog-keydown-escape'}
  <Toolbar.Root>
    <AlertDialog.Root>
      <Toolbar.Button>
        {#snippet render(props)}
          <AlertDialog.Trigger {...props}>dialog</AlertDialog.Trigger>
        {/snippet}
      </Toolbar.Button>
      <AlertDialog.Portal>
        <AlertDialog.Popup />
      </AlertDialog.Portal>
    </AlertDialog.Root>
    <Toolbar.Button>empty</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'popover-render'}
  <Toolbar.Root>
    <Popover.Root>
      <Toolbar.Button>
        {#snippet render(props)}
          <Popover.Trigger data-testid="trigger" {...props} />
        {/snippet}
      </Toolbar.Button>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </Toolbar.Root>
{:else if scenario === 'popover-interact'}
  <Toolbar.Root>
    <Popover.Root {onOpenChange}>
      <Toolbar.Button>
        {#snippet render(props)}
          <Popover.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </Toolbar.Root>
{:else if scenario === 'popover-disabled'}
  <Toolbar.Root>
    <Popover.Root {onOpenChange}>
      <Toolbar.Button disabled>
        {#snippet render(props)}
          <Popover.Trigger {...props} />
        {/snippet}
      </Toolbar.Button>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </Toolbar.Root>
{:else if scenario === 'toggle-render'}
  <Toolbar.Root>
    <Toolbar.Button value="apple">
      {#snippet render(props)}
        <Toggle {...props} />
      {/snippet}
    </Toolbar.Button>
    <ToggleGroup>
      <Toolbar.Button value="one">
        {#snippet render(props)}
          <Toggle {...props} />
        {/snippet}
      </Toolbar.Button>
      <Toolbar.Button value="two">
        {#snippet render(props)}
          <Toggle {...props} />
        {/snippet}
      </Toolbar.Button>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-interact'}
  <Toolbar.Root>
    <Toolbar.Button value="apple">
      {#snippet render(props)}
        <Toggle {onPressedChange} {...props} />
      {/snippet}
    </Toolbar.Button>
    <ToggleGroup>
      <Toolbar.Button value="one">
        {#snippet render(props)}
          <Toggle {onPressedChange} {...props} />
        {/snippet}
      </Toolbar.Button>
      <Toolbar.Button value="two">
        {#snippet render(props)}
          <Toggle {onPressedChange} {...props} />
        {/snippet}
      </Toolbar.Button>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-disabled'}
  <Toolbar.Root>
    <Toolbar.Button disabled value="apple">
      {#snippet render(props)}
        <Toggle {onPressedChange} {...props} />
      {/snippet}
    </Toolbar.Button>
    <ToggleGroup>
      <Toolbar.Button disabled value="one">
        {#snippet render(props)}
          <Toggle {onPressedChange} {...props} />
        {/snippet}
      </Toolbar.Button>
      <Toolbar.Button disabled value="two">
        {#snippet render(props)}
          <Toggle {onPressedChange} {...props} />
        {/snippet}
      </Toolbar.Button>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct'}
  <Toolbar.Root>
    <ToggleGroup defaultValue={['one']} {onValueChange}>
      <Toggle value="one" data-testid="one">One</Toggle>
      <Toggle value="two" data-testid="two">Two</Toggle>
      <Toggle value="three" data-testid="three">Three</Toggle>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct-disabled'}
  <Toolbar.Root>
    <ToggleGroup>
      <Toggle value="one" data-testid="one">One</Toggle>
      <Toggle value="two" data-testid="two" disabled>Two</Toggle>
      <Toggle value="three" data-testid="three">Three</Toggle>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct-multiple'}
  <Toolbar.Root>
    <ToggleGroup multiple defaultValue={['one']} {onValueChange}>
      <Toggle value="one" data-testid="one">One</Toggle>
      <Toggle value="two" data-testid="two">Two</Toggle>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct-controlled'}
  <Toolbar.Root>
    <ToggleGroup
      value={controlledToggleValue}
      onValueChange={(next) => {
        controlledToggleValue = next;
      }}
    >
      <Toggle value="one" data-testid="one">One</Toggle>
      <Toggle value="two" data-testid="two">Two</Toggle>
    </ToggleGroup>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct-group-disabled'}
  <Toolbar.Root>
    <Toolbar.Button data-testid="before">Before</Toolbar.Button>
    <Toolbar.Group disabled>
      <ToggleGroup>
        <Toggle value="one" data-testid="one">One</Toggle>
        <Toggle value="two" data-testid="two">Two</Toggle>
      </ToggleGroup>
    </Toolbar.Group>
    <Toolbar.Button data-testid="after">After</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'toggle-direct-runtime-disabled'}
  <Toolbar.Root>
    <ToggleGroup>
      <Toggle value="one" data-testid="one">One</Toggle>
      <Toggle value="two" data-testid="two" disabled={twoDisabled}>Two</Toggle>
      <Toggle value="three" data-testid="three">Three</Toggle>
    </ToggleGroup>
  </Toolbar.Root>
{/if}
