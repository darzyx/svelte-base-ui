<script lang="ts">
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Combobox } from '../../combobox/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Select } from '../../select/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  export type PopupConformanceKind =
    | 'popover'
    | 'dialog'
    | 'alert-dialog'
    | 'tooltip'
    | 'preview-card'
    | 'menu'
    | 'select'
    | 'combobox';

  let {
    kind,
    root = {},
    trigger = {},
    popup = {},
    portal = {},
    positioner = {},
    customStyle = '',
    controlled = false,
  }: {
    kind: PopupConformanceKind;
    root?: Record<string, any>;
    trigger?: Record<string, any>;
    popup?: Record<string, any>;
    portal?: Record<string, any>;
    positioner?: Record<string, any>;
    customStyle?: string;
    /**
     * When true and `root.open !== undefined`, uses a Svelte 5 locked function binding
     * `bind:open={() => root.open, () => {}}` so parent strictly controls `open` (matching React).
     */
    controlled?: boolean;
  } = $props();

  const rootWithoutOpen = $derived.by(() => {
    const { open: _ignored, ...rest } = root;
    return rest;
  });

  const isLockedControlled = $derived(controlled && root.open !== undefined);
</script>

{#if customStyle}
  {@html `<style>${customStyle}</style>`}
{/if}

{#if kind === 'popover'}
  {#if isLockedControlled}
    <Popover.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <Popover.Trigger {...trigger}>Open</Popover.Trigger>
      <Popover.Portal {...portal}>
        <Popover.Positioner {...positioner}>
          <Popover.Popup {...popup}>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {:else}
    <Popover.Root {...root}>
      <Popover.Trigger {...trigger}>Open</Popover.Trigger>
      <Popover.Portal {...portal}>
        <Popover.Positioner {...positioner}>
          <Popover.Popup {...popup}>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {/if}
{:else if kind === 'dialog'}
  {#if isLockedControlled}
    <Dialog.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <Dialog.Trigger {...trigger}>Open</Dialog.Trigger>
      <Dialog.Portal {...portal}>
        <Dialog.Popup {...popup}>Content</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {:else}
    <Dialog.Root {...root}>
      <Dialog.Trigger {...trigger}>Open</Dialog.Trigger>
      <Dialog.Portal {...portal}>
        <Dialog.Popup {...popup}>Content</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {/if}
{:else if kind === 'alert-dialog'}
  {#if isLockedControlled}
    <AlertDialog.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <AlertDialog.Trigger {...trigger}>Open</AlertDialog.Trigger>
      <AlertDialog.Portal {...portal}>
        <AlertDialog.Popup {...popup}>Content</AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  {:else}
    <AlertDialog.Root {...root}>
      <AlertDialog.Trigger {...trigger}>Open</AlertDialog.Trigger>
      <AlertDialog.Portal {...portal}>
        <AlertDialog.Popup {...popup}>Content</AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  {/if}
{:else if kind === 'tooltip'}
  {#if isLockedControlled}
    <Tooltip.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <Tooltip.Trigger {...trigger}>Open</Tooltip.Trigger>
      <Tooltip.Portal {...portal}>
        <Tooltip.Positioner {...positioner}>
          <Tooltip.Popup {...popup}>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {:else}
    <Tooltip.Root {...root}>
      <Tooltip.Trigger {...trigger}>Open</Tooltip.Trigger>
      <Tooltip.Portal {...portal}>
        <Tooltip.Positioner {...positioner}>
          <Tooltip.Popup {...popup}>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {/if}
{:else if kind === 'preview-card'}
  {#if isLockedControlled}
    <PreviewCard.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <PreviewCard.Trigger href="#preview" {...trigger}>Open</PreviewCard.Trigger>
      <PreviewCard.Portal {...portal}>
        <PreviewCard.Positioner {...positioner}>
          <PreviewCard.Popup {...popup}>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  {:else}
    <PreviewCard.Root {...root}>
      <PreviewCard.Trigger href="#preview" {...trigger}>Open</PreviewCard.Trigger>
      <PreviewCard.Portal {...portal}>
        <PreviewCard.Positioner {...positioner}>
          <PreviewCard.Popup {...popup}>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  {/if}
{:else if kind === 'menu'}
  {#if isLockedControlled}
    <Menu.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <Menu.Trigger {...trigger}>Open</Menu.Trigger>
      <Menu.Portal {...portal}>
        <Menu.Positioner {...positioner}>
          <Menu.Popup {...popup}>
            <Menu.Item>Item 1</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else}
    <Menu.Root {...root}>
      <Menu.Trigger {...trigger}>Open</Menu.Trigger>
      <Menu.Portal {...portal}>
        <Menu.Positioner {...positioner}>
          <Menu.Popup {...popup}>
            <Menu.Item>Item 1</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {/if}
{:else if kind === 'select'}
  {#if isLockedControlled}
    <Select.Root bind:open={() => root.open, () => {}} {...rootWithoutOpen}>
      <Select.Trigger {...trigger}>
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal {...portal}>
        <Select.Positioner {...positioner}>
          <Select.Popup {...popup}>
            <Select.Item value="a">Item A</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {:else}
    <Select.Root {...root}>
      <Select.Trigger {...trigger}>
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal {...portal}>
        <Select.Positioner {...positioner}>
          <Select.Popup {...popup}>
            <Select.Item value="a">Item A</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {/if}
{:else if kind === 'combobox'}
  {#if isLockedControlled}
    <Combobox.Root
      items={['Alpha', 'Beta']}
      bind:open={() => root.open, () => {}}
      {...rootWithoutOpen}
    >
      <Combobox.Input {...trigger} />
      <Combobox.Portal {...portal}>
        <Combobox.Positioner {...positioner}>
          <Combobox.Popup {...popup}>
            <Combobox.List>
              {#snippet item(val)}
                <Combobox.Item value={val}>{val}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  {:else}
    <Combobox.Root items={['Alpha', 'Beta']} {...root}>
      <Combobox.Input {...trigger} />
      <Combobox.Portal {...portal}>
        <Combobox.Positioner {...positioner}>
          <Combobox.Popup {...popup}>
            <Combobox.List>
              {#snippet item(val)}
                <Combobox.Item value={val}>{val}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  {/if}
{/if}
