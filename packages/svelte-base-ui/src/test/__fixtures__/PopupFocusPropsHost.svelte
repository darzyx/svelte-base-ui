<script lang="ts">
  import { Dialog } from '../../dialog/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { Select } from '../../select/index.js';
  import type { InitialFocusProp, ReturnFocusProp } from '../../floating/types.js';

  export type PopupFocusPropsKind =
    | 'dialog-modal'
    | 'dialog-non-modal'
    | 'popover'
    | 'menu'
    | 'select';

  export interface FocusTargets {
    readonly outside: { readonly current: HTMLInputElement | null };
    readonly inside: { readonly current: HTMLInputElement | null };
  }

  let {
    kind,
    withPopupInputs = false,
    makeInitialFocus,
    makeFinalFocus,
  }: {
    kind: PopupFocusPropsKind;
    withPopupInputs?: boolean;
    makeInitialFocus?: (targets: FocusTargets) => InitialFocusProp;
    makeFinalFocus?: (targets: FocusTargets) => ReturnFocusProp;
  } = $props();

  let outsideEl = $state<HTMLInputElement | null>(null);
  let insideEl = $state<HTMLInputElement | null>(null);

  const targets: FocusTargets = {
    outside: {
      get current() {
        return outsideEl;
      },
    },
    inside: {
      get current() {
        return insideEl;
      },
    },
  };

  const initialFocus = $derived(makeInitialFocus ? makeInitialFocus(targets) : undefined);
  const finalFocus = $derived(makeFinalFocus ? makeFinalFocus(targets) : undefined);
</script>

<div>
  <input data-testid="outside-before" />

  {#if kind === 'dialog-modal' || kind === 'dialog-non-modal'}
    <Dialog.Root modal={kind === 'dialog-modal'}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup {initialFocus} {finalFocus}>
          {#if withPopupInputs}
            <input data-testid="inside-1" />
            <input data-testid="inside-2" bind:this={insideEl} />
          {/if}
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {:else if kind === 'popover'}
    <Popover.Root>
      <Popover.Trigger>Open</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup {initialFocus} {finalFocus}>
            {#if withPopupInputs}
              <input data-testid="inside-1" />
              <input data-testid="inside-2" bind:this={insideEl} />
            {/if}
            <Popover.Close>Close</Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {:else if kind === 'menu'}
    <Menu.Root>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup {finalFocus}>
            <Menu.Item>Close</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if kind === 'select'}
    <Select.Root>
      <Select.Trigger>
        <Select.Value placeholder="Open" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={false}>
          <Select.Popup {finalFocus}>
            <Select.Item value="close">Close</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {/if}

  <input data-testid="outside-target" bind:this={outsideEl} />
</div>
