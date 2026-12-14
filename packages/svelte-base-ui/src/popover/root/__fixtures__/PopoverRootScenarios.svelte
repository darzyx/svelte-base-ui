<script lang="ts">
  import { Popover } from '../../index.js';
  import { Menu } from '../../../menu/index.js';
  import { Combobox } from '../../../combobox/index.js';
  import type {
    PopoverRootActions,
    PopoverRootChangeEventDetails,
  } from '../../types.js';
  import PopoverVariant, { type PopoverVariantMode } from './PopoverVariant.svelte';

  let {
    scenario,
    mode = 'contained',
    onOpenChange,
    onOpenChangeComplete,
    onActions,
    portalContainer,
  }: {
    scenario:
      | 'basic'
      | 'rewire-dismiss'
      | 'controlled-onchange'
      | 'controlled-prevent-unmount-reopen'
      | 'controlled-external-hover'
      | 'controlled-trigger-hover'
      | 'safe-polygon-cleanup'
      | 'nested-menu-enter'
      | 'nested-menu-pointer'
      | 'default-open'
      | 'default-open-hover'
      | 'delay'
      | 'close-delay'
      | 'hover-close-transition'
      | 'cancel-close-press'
      | 'uncontrolled-prevent-unmount-reopen'
      | 'focus-keep-mounted-close'
      | 'focus-keep-mounted-reopen'
      | 'focus-hover-no-move'
      | 'focus-hover-close-no-change'
      | 'focus-tab-forward-immediate'
      | 'focus-nested-combobox-tab-forward'
      | 'focus-nested-combobox-tab-backward'
      | 'focus-shift-tab-immediate'
      | 'focus-between-shift-tab-trigger'
      | 'focus-between-tab-forward'
      | 'focus-between-shift-tab-popup'
      | 'focus-between-shift-tab-twice'
      | 'focus-preceding-tab-forward'
      | 'focus-preceding-shift-tab'
      | 'outside-press-user-backdrop'
      | 'outside-press-internal-backdrop'
      | 'outside-press-shadow-inside'
      | 'outside-press-shadow-outside'
      | 'non-modal-pointerdown-focus-leave'
      | 'non-modal-nested-menu-tab'
      | 'non-modal-exit-animation-tab'
      | 'non-modal-no-other-tabbable'
      | 'pointerdown-removal'
      | 'actions-unmount'
      | 'actions-no-repeat-complete'
      | 'actions-deferred-close-opt-out'
      | 'actions-ignore-while-open'
      | 'actions-close-and-unmount-batch'
      | 'actions-unmount-while-open-then-close'
      | 'actions-unmount-and-reopen-batch'
      | 'actions-unmount-twice-batch'
      | 'actions-close'
      | 'modal-true'
      | 'modal-true-with-close'
      | 'modal-true-without-close'
      | 'modal-false'
      | 'modal-hover-then-click'
      | 'modal-hover-impatient-reopen'
      | 'scroll-lock-wide'
      | 'scroll-lock-narrow'
      | 'nested-programmatic-focus'
      | 'nested-press-start-inside-end-outside'
      | 'nested-combobox-touch-scroll'
      | 'nested-click-parent-closes-child'
      | 'prevent-unmount-canceled-sync-close'
      | 'prevent-unmount-remount-open';
    mode?: PopoverVariantMode;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onActions?: (actions: PopoverRootActions | null) => void;
    portalContainer?: HTMLElement | ShadowRoot | null;
  } = $props();

  let controlledOpen = $state(false);
  let controlledOpenInitiallyTrue = $state(true);
  let preventNextUnmount = true;
  let reopenOnComplete = true;
  let optOut = true;
  let dialogNode = $state<HTMLDialogElement | null>(null);
  let showRemoveButton = $state(true);
  let childOpen = $state(false);

  const syncCloseHandle = Popover.createHandle();
  let closeAttempts = 0;

  const remountHandle = Popover.createHandle();
  let showRoot = $state(true);
  let remountOpen = $state(false);

  const fruits = Array.from({ length: 50 }, (_, i) => String(i));
</script>

{#if scenario === 'basic'}
  <PopoverVariant {mode} />
{:else if scenario === 'rewire-dismiss'}
  <PopoverVariant {mode} rootProps={{ modal: false }}>
    {#snippet popupChildren()}
      <Popover.Close>Close</Popover.Close>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'controlled-onchange'}
  <PopoverVariant
    {mode}
    rootProps={{
      open: controlledOpen,
      onOpenChange: (nextOpen, details) => {
        onOpenChange?.(controlledOpen, details);
        controlledOpen = nextOpen;
      },
    }}
  />
{:else if scenario === 'controlled-prevent-unmount-reopen'}
  <button
    type="button"
    onclick={() => {
      controlledOpen = true;
    }}
  >
    Open externally
  </button>
  <PopoverVariant
    {mode}
    rootProps={{
      open: controlledOpen,
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen && preventNextUnmount) {
          preventNextUnmount = false;
          details.preventUnmountOnClose();
        }
        controlledOpen = nextOpen;
      },
    }}
  />
{:else if scenario === 'controlled-external-hover'}
  <button
    type="button"
    onclick={() => {
      controlledOpen = true;
    }}
  >
    Show
  </button>
  <PopoverVariant
    {mode}
    rootProps={{
      open: controlledOpen,
      onOpenChange: (nextOpen) => {
        controlledOpen = nextOpen;
      },
    }}
    triggerProps={{ openOnHover: true, delay: 0 }}
  />
{:else if scenario === 'controlled-trigger-hover'}
  <PopoverVariant
    {mode}
    rootProps={{
      open: controlledOpen,
      onOpenChange: (nextOpen) => {
        controlledOpen = nextOpen;
      },
    }}
    triggerProps={{ openOnHover: true, delay: 0 }}
  />
{:else if scenario === 'safe-polygon-cleanup'}
  <PopoverVariant
    {mode}
    rootProps={{ modal: false }}
    triggerProps={{ openOnHover: true, delay: 0, closeDelay: 0 }}
  />
{:else if scenario === 'nested-menu-enter'}
  <dialog open bind:this={dialogNode}>
    <PopoverVariant {mode} portalProps={{ container: dialogNode ?? undefined }}>
      {#snippet popupChildren()}
        <Menu.Root>
          <Menu.Trigger>Open nested</Menu.Trigger>
          <Menu.Portal container={dialogNode ?? undefined}>
            <Menu.Positioner>
              <Menu.Popup data-testid="menu-popup">Nested Menu</Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      {/snippet}
    </PopoverVariant>
  </dialog>
{:else if scenario === 'nested-menu-pointer'}
  <dialog open bind:this={dialogNode}>
    <PopoverVariant {mode} portalProps={{ container: dialogNode ?? undefined }}>
      {#snippet popupChildren()}
        <Menu.Root>
          <Menu.Trigger>Open nested</Menu.Trigger>
          <Menu.Portal container={dialogNode ?? undefined}>
            <Menu.Positioner>
              <Menu.Popup data-testid="menu-popup">
                <Menu.Item closeOnClick={false}>Item</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      {/snippet}
    </PopoverVariant>
  </dialog>
{:else if scenario === 'default-open'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true }} />
{:else if scenario === 'default-open-hover'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true }} triggerProps={{ openOnHover: true }} />
{:else if scenario === 'delay'}
  <PopoverVariant {mode} triggerProps={{ openOnHover: true, delay: 100 }} />
{:else if scenario === 'close-delay'}
  <PopoverVariant {mode} triggerProps={{ openOnHover: true, closeDelay: 100 }} />
{:else if scenario === 'hover-close-transition'}
  <PopoverVariant
    {mode}
    portalProps={{ keepMounted: true }}
    triggerProps={{ openOnHover: true, delay: 1 }}
    popupProps={{ class: 'animation-test-indicator' }}
  />
{:else if scenario === 'cancel-close-press'}
  <PopoverVariant
    {mode}
    triggerProps={{ id: 'trigger-1' }}
    rootProps={{ onOpenChange }}
  >
    {#snippet popupChildren()}
      <Popover.Close data-testid="close" id="close-button">Close</Popover.Close>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'uncontrolled-prevent-unmount-reopen'}
  <PopoverVariant
    {mode}
    rootProps={{
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen && preventNextUnmount) {
          preventNextUnmount = false;
          details.preventUnmountOnClose();
        }
      },
    }}
  />
{:else if scenario === 'focus-keep-mounted-close'}
  <div>
    <input type="text" />
    <PopoverVariant {mode} portalProps={{ keepMounted: true }}>
      {#snippet popupChildren()}
        <Popover.Close>Close</Popover.Close>
      {/snippet}
    </PopoverVariant>
    <input type="text" />
  </div>
{:else if scenario === 'focus-keep-mounted-reopen'}
  <div>
    <input />
    <PopoverVariant {mode} portalProps={{ keepMounted: true }}>
      {#snippet afterTrigger()}
        <input data-testid="after" />
      {/snippet}
      {#snippet popupChildren()}
        <button data-testid="inside">Inside</button>
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'focus-hover-no-move'}
  <PopoverVariant {mode} triggerProps={{ openOnHover: true, delay: 0 }}>
    {#snippet popupChildren()}
      <Popover.Close>Close</Popover.Close>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'focus-hover-close-no-change'}
  <div>
    <input type="text" data-testid="first-input" />
    <PopoverVariant
      {mode}
      triggerProps={{ openOnHover: true, delay: 0, closeDelay: 0 }}
      popupProps={{ class: 'popup' }}
    >
      {#snippet popupChildren()}{/snippet}
    </PopoverVariant>
    <input type="text" data-testid="last-input" />
  </div>
{:else if scenario === 'focus-tab-forward-immediate'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-nested-combobox-tab-forward'}
  <div>
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }} portalProps={{ keepMounted: true }}>
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <Combobox.Root items={['a', 'b']}>
          <Combobox.Input data-testid="combobox-input" />
          <Combobox.Portal>
            <Combobox.Positioner>
              <Combobox.Popup>
                <Combobox.List>
                  {#snippet item(val)}
                    <Combobox.Item value={val}>{val}</Combobox.Item>
                  {/snippet}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'focus-nested-combobox-tab-backward'}
  <div>
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }} portalProps={{ keepMounted: true }}>
      {#snippet popupChildren()}
        <Combobox.Root items={['a', 'b']}>
          <Combobox.Input data-testid="combobox-input" />
          <Combobox.Portal>
            <Combobox.Positioner>
              <Combobox.Popup>
                <Combobox.List>
                  {#snippet item(val)}
                    <Combobox.Item value={val}>{val}</Combobox.Item>
                  {/snippet}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'focus-shift-tab-immediate'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-between-shift-tab-trigger'}
  <div>
    <input data-testid="before" />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-between-tab-forward'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-between-shift-tab-popup'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet afterTrigger()}
        <input />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-between-shift-tab-twice'}
  <div>
    <input data-testid="focus-target" />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
      {#snippet afterTrigger()}
        <input />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-preceding-tab-forward'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }} triggerPlacement="after-content">
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'focus-preceding-shift-tab'}
  <div>
    <input />
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }} triggerPlacement="after-content">
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
    <input />
  </div>
{:else if scenario === 'outside-press-user-backdrop'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true, onOpenChange }}>
    {#snippet portalExtra()}
      <Popover.Backdrop data-testid="backdrop" />
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'outside-press-internal-backdrop'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true, onOpenChange, modal: true }} />
{:else if scenario === 'outside-press-shadow-inside'}
  <button data-testid="outside">Outside</button>
  <PopoverVariant
    {mode}
    rootProps={{ defaultOpen: true, onOpenChange }}
    portalProps={{ container: portalContainer ?? undefined }}
  />
{:else if scenario === 'outside-press-shadow-outside'}
  <PopoverVariant
    {mode}
    rootProps={{ defaultOpen: true, onOpenChange }}
    portalProps={{ container: portalContainer ?? undefined }}
  />
{:else if scenario === 'non-modal-pointerdown-focus-leave'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
    {#snippet popupChildren()}
      <button data-testid="inside">Inside</button>
    {/snippet}
  </PopoverVariant>
  <button data-testid="outside">Outside</button>
{:else if scenario === 'non-modal-nested-menu-tab'}
  <div>
    <PopoverVariant {mode} rootProps={{ defaultOpen: true }} portalProps={{ keepMounted: true }}>
      {#snippet popupChildren()}
        <button type="button" data-testid="before">Before</button>
        <Menu.Root>
          <Menu.Trigger>Menu</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner>
              <Menu.Popup>
                <Menu.Item>Item</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <button type="button" data-testid="after">After</button>
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'non-modal-exit-animation-tab'}
  <div>
    <PopoverVariant {mode} popupProps={{ class: 'popup' }}>
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'non-modal-no-other-tabbable'}
  <PopoverVariant {mode} />
{:else if scenario === 'pointerdown-removal'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true, modal: 'trap-focus' }}>
    {#snippet popupChildren()}
      {#if showRemoveButton}
        <button
          data-testid="remove"
          onpointerdown={() => {
            showRemoveButton = false;
          }}
        >
          Remove on pointer down
        </button>
      {/if}
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'actions-unmount'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{
      onOpenChange: (_open, details) => {
        details.preventUnmountOnClose();
      },
    }}
  />
{:else if scenario === 'actions-no-repeat-complete'}
  <PopoverVariant {mode} {onActions} rootProps={{ onOpenChangeComplete }} />
{:else if scenario === 'actions-deferred-close-opt-out'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{
      open: controlledOpenInitiallyTrue,
      onOpenChangeComplete,
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen) {
          details.preventUnmountOnClose();
        }
        queueMicrotask(() => {
          controlledOpenInitiallyTrue = nextOpen;
        });
      },
    }}
  />
{:else if scenario === 'actions-ignore-while-open'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{ defaultOpen: true, onOpenChangeComplete }}
  />
{:else if scenario === 'actions-close-and-unmount-batch'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{
      defaultOpen: true,
      onOpenChangeComplete,
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen) {
          details.preventUnmountOnClose();
        }
      },
    }}
  />
{:else if scenario === 'actions-unmount-while-open-then-close'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{ defaultOpen: true, onOpenChangeComplete }}
  />
{:else if scenario === 'actions-unmount-and-reopen-batch'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{
      open: controlledOpenInitiallyTrue,
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen && optOut) {
          details.preventUnmountOnClose();
        }
        controlledOpenInitiallyTrue = nextOpen;
      },
      onOpenChangeComplete: (nextOpen) => {
        onOpenChangeComplete?.(nextOpen);
        if (!nextOpen && reopenOnComplete) {
          reopenOnComplete = false;
          controlledOpenInitiallyTrue = true;
          optOut = false;
        }
      },
    }}
  />
{:else if scenario === 'actions-unmount-twice-batch'}
  <PopoverVariant
    {mode}
    {onActions}
    rootProps={{
      defaultOpen: true,
      onOpenChangeComplete,
      onOpenChange: (nextOpen, details) => {
        if (!nextOpen) {
          details.preventUnmountOnClose();
        }
      },
    }}
  />
{:else if scenario === 'actions-close'}
  <PopoverVariant {mode} {onActions} rootProps={{ defaultOpen: true }} />
{:else if scenario === 'modal-true'}
  <div>
    <PopoverVariant {mode} rootProps={{ modal: true }} />
    <button>Outside</button>
  </div>
{:else if scenario === 'modal-true-with-close'}
  <div>
    <PopoverVariant {mode} rootProps={{ modal: true }}>
      {#snippet popupChildren()}
        <Popover.Close>Close</Popover.Close>
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'modal-true-without-close'}
  <div>
    <PopoverVariant {mode} rootProps={{ defaultOpen: true, modal: true }}>
      {#snippet afterTrigger()}
        <input data-testid="focus-target" />
      {/snippet}
      {#snippet popupChildren()}
        <input data-testid="input-inside" />
      {/snippet}
    </PopoverVariant>
  </div>
{:else if scenario === 'modal-false'}
  <div>
    <PopoverVariant {mode} rootProps={{ modal: false }} />
    <button>Outside</button>
  </div>
{:else if scenario === 'modal-hover-then-click'}
  <PopoverVariant
    {mode}
    rootProps={{ modal: true }}
    triggerProps={{ openOnHover: true, delay: 0 }}
  />
{:else if scenario === 'modal-hover-impatient-reopen'}
  <PopoverVariant {mode} triggerProps={{ openOnHover: true, delay: 100 }}>
    {#snippet popupChildren()}
      <Popover.Close>Close</Popover.Close>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'scroll-lock-wide'}
  <Popover.Root modal>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner data-testid="positioner" style={{ width: 'calc(100vw - 10px)' }}>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'scroll-lock-narrow'}
  <Popover.Root modal>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner data-testid="positioner" style={{ width: '240px' }}>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'nested-programmatic-focus'}
  <Popover.Root>
    <Popover.Trigger>Parent trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="parent-popup">
          <button
            type="button"
            onclick={() => {
              childOpen = true;
            }}
          >
            Open child programmatically
          </button>

          <Popover.Root
            open={childOpen}
            triggerId="child-reference"
            onOpenChange={(nextOpen) => {
              childOpen = nextOpen;
            }}
          >
            <Popover.Trigger id="child-reference">Child reference</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner>
                <Popover.Popup data-testid="child-popup">
                  <Popover.Close>Close child</Popover.Close>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>

          <Popover.Close>Close parent</Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'nested-press-start-inside-end-outside'}
  <div>
    <button type="button" data-testid="outside">Outside</button>
    <Popover.Root defaultOpen>
      <Popover.Trigger>Parent</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="parent-popup">
            <Popover.Root>
              <Popover.Trigger>Child</Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner>
                  <Popover.Popup data-testid="child-popup">Child content</Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if scenario === 'nested-combobox-touch-scroll'}
  <PopoverVariant {mode} rootProps={{ defaultOpen: true }}>
    {#snippet popupChildren()}
      <Combobox.Root items={fruits} defaultOpen>
        <Combobox.Input placeholder="Choose a fruit" />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup
              data-testid="combobox-popup"
              style={{ maxHeight: 200, overflow: 'auto' }}
            >
              <Combobox.List>
                {#snippet item(val)}
                  <Combobox.Item value={val} style={{ height: 100 }}>
                    {val}
                  </Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'nested-click-parent-closes-child'}
  <PopoverVariant
    {mode}
    triggerProps={{ 'data-testid': 'parent-trigger' }}
    popupProps={{ 'data-testid': 'parent-popup' }}
  >
    {#snippet popupChildren()}
      <PopoverVariant
        mode="contained"
        triggerProps={{ 'data-testid': 'child-trigger' }}
        popupProps={{ 'data-testid': 'child-popup' }}
      >
        {#snippet popupChildren()}{/snippet}
      </PopoverVariant>
    {/snippet}
  </PopoverVariant>
{:else if scenario === 'prevent-unmount-canceled-sync-close'}
  <button
    type="button"
    onclick={() => {
      syncCloseHandle.close();
    }}
  >
    Close popover
  </button>
  <Popover.Root
    handle={syncCloseHandle}
    defaultOpen
    defaultTriggerId="trigger"
    onOpenChange={(nextOpen, details) => {
      if (nextOpen) return;
      closeAttempts += 1;
      if (closeAttempts === 1) {
        details.preventUnmountOnClose();
        details.cancel();
        syncCloseHandle.close();
      }
    }}
  >
    <Popover.Trigger handle={syncCloseHandle} id="trigger">Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popup">Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'prevent-unmount-remount-open'}
  <button
    type="button"
    onclick={() => {
      showRoot = false;
    }}
  >
    Unmount root
  </button>
  <button
    type="button"
    onclick={() => {
      remountOpen = true;
      showRoot = true;
    }}
  >
    Remount open
  </button>
  {#if showRoot}
    <Popover.Root
      handle={remountHandle}
      defaultOpen={remountOpen}
      defaultTriggerId="trigger"
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && preventNextUnmount) {
          preventNextUnmount = false;
          details.preventUnmountOnClose();
        }
      }}
    >
      <Popover.Trigger handle={remountHandle} id="trigger">Toggle</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popup">Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {/if}
{/if}
