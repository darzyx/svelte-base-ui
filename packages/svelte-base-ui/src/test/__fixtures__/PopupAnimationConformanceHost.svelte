<script lang="ts">
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Combobox } from '../../combobox/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Select } from '../../select/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  export type PopupAnimationKind =
    | 'popover'
    | 'tooltip'
    | 'preview-card'
    | 'menu'
    | 'select'
    | 'combobox'
    | 'dialog'
    | 'alert-dialog';

  let {
    kind,
    open = false,
    onOpenChange,
    onOpenChangeComplete,
    keepMounted = false,
    popupClass = '',
    customStyle = '',
  }: {
    kind: PopupAnimationKind;
    open?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    keepMounted?: boolean;
    popupClass?: string;
    customStyle?: string;
  } = $props();
</script>

{#if customStyle}
  {@html `<style>${customStyle}</style>`}
{/if}

{#if kind === 'popover'}
  <Popover.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <Popover.Trigger data-testid="trigger">Trigger</Popover.Trigger>
    <Popover.Portal {keepMounted}>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup" class={popupClass}>Popup</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if kind === 'tooltip'}
  <Tooltip.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <Tooltip.Trigger delay={0} data-testid="trigger">Trigger</Tooltip.Trigger>
    <Tooltip.Portal {keepMounted}>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="popup" class={popupClass}>Popup</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if kind === 'preview-card'}
  <PreviewCard.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <PreviewCard.Trigger href="#trigger" delay={0} data-testid="trigger">
      Trigger
    </PreviewCard.Trigger>
    <PreviewCard.Portal {keepMounted}>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="popup" class={popupClass}>Popup</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if kind === 'menu'}
  <Menu.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <Menu.Trigger data-testid="trigger">Trigger</Menu.Trigger>
    <Menu.Portal {keepMounted}>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup" class={popupClass}>
          <Menu.Item>Item 1</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if kind === 'select'}
  <Select.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <Select.Trigger data-testid="trigger">
      <Select.Value placeholder="Choose" />
    </Select.Trigger>
    <Select.Portal {keepMounted}>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup data-testid="popup" class={popupClass}>
          <Select.Item value="a"><Select.ItemText>Option A</Select.ItemText></Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if kind === 'combobox'}
  <Combobox.Root
    items={['Alpha', 'Beta']}
    bind:open={() => open, () => {}}
    {onOpenChange}
    {onOpenChangeComplete}
  >
    <Combobox.Input data-testid="trigger" />
    <Combobox.Portal {keepMounted}>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class={popupClass}>
          <Combobox.List>
            {#snippet item(val)}
              <Combobox.Item value={val}>{val}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if kind === 'dialog'}
  <Dialog.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <Dialog.Trigger data-testid="trigger">Trigger</Dialog.Trigger>
    <Dialog.Portal {keepMounted}>
      <Dialog.Popup data-testid="popup" class={popupClass}>Popup</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if kind === 'alert-dialog'}
  <AlertDialog.Root bind:open={() => open, () => {}} {onOpenChange} {onOpenChangeComplete}>
    <AlertDialog.Trigger data-testid="trigger">Trigger</AlertDialog.Trigger>
    <AlertDialog.Portal {keepMounted}>
      <AlertDialog.Popup data-testid="popup" class={popupClass}>Popup</AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{/if}
