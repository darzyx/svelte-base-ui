<script lang="ts">
  import { Dialog } from '../../index.js';
  import { AlertDialog } from '../../../alert-dialog/index.js';
  import { Menu } from '../../../menu/index.js';
  import { Select } from '../../../select/index.js';
  import { NumberField } from '../../../number-field/index.js';
  import { ScrollArea } from '../../../scroll-area/index.js';
  import TestDialogVariant, { type TriggerVariant } from './TestDialogVariant.svelte';
  import DialogOpenChangeSpy from './DialogOpenChangeSpy.svelte';
  import DialogParentProbe from './DialogParentProbe.svelte';

  interface Props {
    scenario: string;
    variant?: TriggerVariant | undefined;
    open?: boolean | undefined;
    modal?: boolean | 'trap-focus' | undefined;
    disablePointerDismissal?: boolean | undefined;
    portalContainer?: HTMLElement | ShadowRoot | undefined;
    outerContainer?: HTMLElement | ShadowRoot | undefined;
    nestedContainer?: HTMLElement | ShadowRoot | undefined;
    nestedKind?: 'modal-dialog' | 'non-modal-dialog' | 'alert-dialog' | undefined;
    externalLock?: (() => () => void) | undefined;
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    onInternalOpenChange?: ((details: any) => void) | undefined;
    onTransitionEnd?: (() => void) | undefined;
    onActionsReady?: ((actions: { close: () => void; unmount: () => void }) => void) | undefined;
    onPassiveProbe?: ((event: { type: 'pre' | 'passive'; count: number }) => void) | undefined;
  }

  let {
    scenario,
    variant = 'contained',
    open: openProp,
    modal = true,
    disablePointerDismissal,
    portalContainer,
    outerContainer,
    nestedContainer,
    nestedKind = 'modal-dialog',
    externalLock,
    onOpenChange,
    onOpenChangeComplete,
    onInternalOpenChange,
    onTransitionEnd,
    onActionsReady,
    onPassiveProbe,
  }: Props = $props();

  let localOpen = $state(false);
  let openNested = $state(false);
  let openNested2 = $state(false);
  let showSecondTrigger = $state(false);
  let labelPhase = $state(0);
  let showRemoveButton = $state(true);
  let animVariant = $state<'a' | 'b'>('a');
  let confirmationOpen = $state(false);
  let textValue = $state('');
  let showChildDrawer = $state(true);

  let dialogActions: { close: () => void; unmount: () => void } | undefined = $state();
  const menuDialogHandle = Dialog.createHandle();

  $effect(() => {
    if (dialogActions) {
      onActionsReady?.(dialogActions);
    }
  });

  // For 'passive-effect-order' scenario
  let mountPassiveFlushed = false;
  let teardownPassiveFlushed = false;
  let mountedBeforePassive: boolean | null = null;
  let unmountedBeforePassive: boolean | null = null;
  let phase: 'mount' | 'teardown' = 'mount';

  $effect.pre(() => {
    if (scenario !== 'passive-effect-order') return undefined;
    return () => {
      teardownPassiveFlushed = false;
    };
  });

  $effect(() => {
    if (scenario !== 'passive-effect-order') return undefined;
    mountPassiveFlushed = true;
    return () => {
      teardownPassiveFlushed = true;
    };
  });

  export function getPassiveEffectOrderResult() {
    return { mountedBeforePassive, unmountedBeforePassive };
  }

  export function unmountNestedDrawer() {
    phase = 'teardown';
    showChildDrawer = false;
  }

  let parentDialogStore: any = null;
  function captureParentStore(store: any) {
    if (parentDialogStore !== store) {
      parentDialogStore = store;
      const orig = store.context.onNestedDialogOpen;
      store.context.onNestedDialogOpen = (dialogCount: number, drawerCount: number) => {
        orig?.(dialogCount, drawerCount);
        if (drawerCount > 0 && mountedBeforePassive === null) {
          mountedBeforePassive = !mountPassiveFlushed;
        }
        if (
          phase === 'teardown' &&
          dialogCount === 0 &&
          drawerCount === 0 &&
          unmountedBeforePassive === null
        ) {
          unmountedBeforePassive = !teardownPassiveFlushed;
        }
        onPassiveProbe?.({ type: 'pre', count: drawerCount });
      };
    }
    return '';
  }
</script>

{#if scenario === 'pointerdown-open'}
  <button type="button" onpointerdown={() => (localOpen = true)}>Open</button>
  <Dialog.Root
    open={localOpen}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      localOpen = nextOpen;
    }}
  >
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="backdrop" style={{ position: 'fixed', inset: 0 }} />
      <Dialog.Popup data-testid="popup">Dialog</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'passive-effect-order'}
  <Dialog.Root defaultOpen modal={false}>
    <DialogParentProbe onStore={(store) => captureParentStore(store)} />
    {#if showChildDrawer}
      <Dialog.Root defaultOpen modal={false} isDrawer>
        <Dialog.Portal>
          <Dialog.Popup>Child drawer</Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    {/if}
  </Dialog.Root>
{:else if scenario === 'second-trigger-mounts-while-open'}
  <Dialog.Root modal={false}>
    <Dialog.Trigger id="trigger-1">Trigger 1</Dialog.Trigger>
    {#if showSecondTrigger}
      <Dialog.Trigger id="trigger-2">Trigger 2</Dialog.Trigger>
    {/if}
    <Dialog.Portal>
      <Dialog.Popup>
        <button type="button" onclick={() => (showSecondTrigger = true)}>Mount trigger 2</button>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'rewire-dismiss'}
  <TestDialogVariant {variant} rootProps={{ modal: false }} />
{:else if scenario === 'aria'}
  <TestDialogVariant {variant} rootProps={{ modal: false, open: true }} includeBackdrop>
    {#snippet popupChildren()}
      <Dialog.Title>title text</Dialog.Title>
      <Dialog.Description>description text</Dialog.Description>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'dynamic-labels'}
  <TestDialogVariant {variant} rootProps={{ modal: false, open: true }}>
    {#snippet popupChildren()}
      {#if labelPhase < 2}
        {#key `title-${labelPhase}`}
          <Dialog.Title>Title {labelPhase + 1}</Dialog.Title>
        {/key}
        {#key `desc-${labelPhase}`}
          <Dialog.Description>Description {labelPhase + 1}</Dialog.Description>
        {/key}
      {/if}
      <button type="button" onclick={() => (labelPhase += 1)}>Change labels</button>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'missing-initial-trigger'}
  <Dialog.Root
    bind:this={dialogActions}
    defaultOpen
    defaultTriggerId="missing-trigger"
    modal={false}
    {onOpenChange}
  >
    <Dialog.Portal>
      <Dialog.Popup>Dialog</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'backdrop-modal-openchange'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, onOpenChange }} />
{:else if scenario === 'outside-nonmodal-openchange'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, onOpenChange, modal: false }} />
{:else if scenario === 'user-backdrop-click'}
  <TestDialogVariant
    {variant}
    rootProps={{ defaultOpen: true, onOpenChange }}
    popupProps={{ style: { position: 'fixed', zIndex: 10 } }}
    includeBackdrop
  />
{:else if scenario === 'internal-openchange-escape'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, onOpenChange }}>
    {#snippet popupChildren()}
      <DialogOpenChangeSpy onOpenChange={(d) => onInternalOpenChange?.(d)} />
      <p>Dialog content</p>
      <Dialog.Close>Close</Dialog.Close>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'disable-pointer-dismissal'}
  <div data-testid="outside">
    <TestDialogVariant
      {variant}
      rootProps={{
        defaultOpen: true,
        onOpenChange,
        disablePointerDismissal,
        modal: false,
      }}
    />
  </div>
{:else if scenario === 'intentional-user-backdrop'}
  <TestDialogVariant
    {variant}
    rootProps={{ defaultOpen: true, onOpenChange, modal: false }}
    includeBackdrop
  />
{:else if scenario === 'intentional-internal-backdrop'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, onOpenChange, modal: true }} />
{:else if scenario === 'shadow-user-backdrop'}
  <TestDialogVariant
    {variant}
    rootProps={{ defaultOpen: true, onOpenChange, modal: true }}
    portalProps={{ container: portalContainer }}
    includeBackdrop
  />
{:else if scenario === 'shadow-same-root'}
  <button data-testid="outside">Outside</button>
  <TestDialogVariant
    {variant}
    rootProps={{ defaultOpen: true, onOpenChange, modal: false }}
    portalProps={{ container: portalContainer }}
  />
{:else if scenario === 'shadow-outside'}
  <TestDialogVariant
    {variant}
    rootProps={{ defaultOpen: true, onOpenChange, modal }}
    portalProps={{ container: portalContainer }}
  />
{:else if scenario === 'exit-transition'}
  <TestDialogVariant
    {variant}
    rootProps={{ open: openProp, modal: false }}
    portalProps={{ keepMounted: true }}
    popupProps={{
      class: 'dialog',
      ontransitionend: onTransitionEnd,
    }}
  >
    {#snippet popupChildren()}{/snippet}
  </TestDialogVariant>
{:else if scenario === 'modal-default-open'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, modal }} />
{:else if scenario === 'modal-internal-backdrop'}
  <div>
    <TestDialogVariant {variant} rootProps={{ modal }} />
    <button type="button">Outside</button>
  </div>
{:else if scenario === 'non-nested-chain'}
  <div>
    <TestDialogVariant {variant} triggerLabel="Open base">
      {#snippet popupChildren()}
        <button type="button" onclick={() => (openNested = true)}>Open nested 1</button>
      {/snippet}
    </TestDialogVariant>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: openNested,
        onOpenChange: (next: boolean) => (openNested = next),
      }}
    >
      {#snippet popupChildren()}
        <button type="button" onclick={() => (openNested2 = true)}>Open nested 2</button>
      {/snippet}
    </TestDialogVariant>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: openNested2,
        onOpenChange: (next: boolean) => (openNested2 = next),
      }}
    >
      {#snippet popupChildren()}
        Final nested
      {/snippet}
    </TestDialogVariant>
  </div>
{:else if scenario === 'non-nested-one-by-one'}
  <div>
    <TestDialogVariant
      {variant}
      triggerLabel="Open base"
      popupProps={{ 'data-testid': 'level-1' }}
    >
      {#snippet popupChildren()}
        <button type="button" onclick={() => (openNested = true)}>Open nested 1</button>
      {/snippet}
    </TestDialogVariant>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: openNested,
        onOpenChange: (next: boolean) => (openNested = next),
      }}
      popupProps={{ 'data-testid': 'level-2' }}
    >
      {#snippet popupChildren()}
        <button type="button" onclick={() => (openNested2 = true)}>Open nested 2</button>
      {/snippet}
    </TestDialogVariant>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: openNested2,
        onOpenChange: (next: boolean) => (openNested2 = next),
      }}
      popupProps={{ 'data-testid': 'level-3' }}
    >
      {#snippet popupChildren()}
        Final nested
      {/snippet}
    </TestDialogVariant>
  </div>
{:else if scenario === 'nested-menu'}
  <TestDialogVariant {variant}>
    {#snippet popupChildren()}
      <Menu.Root>
        <Menu.Trigger>Open menu</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner data-testid="menu-positioner">
            <Menu.Popup>
              <Menu.Item>Item</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'nested-select'}
  <TestDialogVariant {variant}>
    {#snippet popupChildren()}
      <Select.Root>
        <Select.Trigger data-testid="select-trigger">Open select</Select.Trigger>
        <Select.Portal>
          <Select.Positioner data-testid="select-positioner">
            <Select.Popup>
              <Select.Item value="item">Item</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'menu-with-nested-dialog'}
  <Menu.Root>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <TestDialogVariant
            {variant}
            triggerLabel="Open dialog"
            wrapTriggerInMenuItem
          />
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'pointerdown-remove-child'}
  <TestDialogVariant {variant} rootProps={{ defaultOpen: true, modal: 'trap-focus' }}>
    {#snippet popupChildren()}
      {#if showRemoveButton}
        <button
          type="button"
          data-testid="remove"
          onpointerdown={() => (showRemoveButton = false)}
        >
          Remove on pointer down
        </button>
      {/if}
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'numberfield-scrub'}
  <TestDialogVariant variant="contained" rootProps={{ defaultOpen: true, modal: false }}>
    {#snippet popupChildren()}
      <NumberField.Root defaultValue={100}>
        <NumberField.ScrubArea data-testid="scrub-area">
          <span>Amount</span>
        </NumberField.ScrubArea>
        <NumberField.Input aria-label="Amount" />
      </NumberField.Root>
    {/snippet}
  </TestDialogVariant>
{:else if scenario === 'restarted-enter-animation'}
  <div>
    <button type="button" onclick={() => (localOpen = true)}>Open externally</button>
    <button type="button" onclick={() => (animVariant = animVariant === 'a' ? 'b' : 'a')}>
      Swap animation
    </button>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: localOpen,
        onOpenChange: (next: boolean) => (localOpen = next),
        onOpenChangeComplete,
      }}
      popupProps={{
        class: `animation-test-indicator animation-${animVariant}`,
      }}
    />
  </div>
{:else if scenario === 'dismiss-during-enter'}
  <div>
    <button type="button" onclick={() => (localOpen = true)}>Open externally</button>
    <TestDialogVariant
      {variant}
      rootProps={{
        open: localOpen,
        onOpenChange: (next: boolean) => (localOpen = next),
        onOpenChangeComplete,
      }}
      popupProps={{
        class: 'animation-test-indicator',
      }}
    />
  </div>
{:else if scenario === 'right-button-outside'}
  <div>
    <button data-testid="outside">Outside</button>
    <Dialog.Root defaultOpen modal="trap-focus" {onOpenChange}>
      <Dialog.Portal>
        <Dialog.Popup>Dialog</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
{:else if scenario === 'closed-shadow-nested'}
  <Dialog.Root defaultOpen modal={nestedKind !== 'non-modal-dialog'} {onOpenChange}>
    <Dialog.Portal container={outerContainer}>
      {#if nestedKind !== 'non-modal-dialog'}
        <Dialog.Backdrop />
      {/if}
      <Dialog.Popup data-testid="outer">
        {#if nestedKind === 'modal-dialog'}
          <Dialog.Root>
            <Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
            <Dialog.Portal container={nestedContainer}>
              <Dialog.Backdrop />
              <Dialog.Popup data-testid="nested">
                <Dialog.Close data-testid="close-nested">Close</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        {:else if nestedKind === 'non-modal-dialog'}
          <Dialog.Root modal={false}>
            <Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
            <Dialog.Portal container={nestedContainer}>
              <Dialog.Popup data-testid="nested">
                <Dialog.Close data-testid="close-nested">Close</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        {:else}
          <AlertDialog.Root>
            <AlertDialog.Trigger data-testid="open-nested">Open nested</AlertDialog.Trigger>
            <AlertDialog.Portal container={nestedContainer}>
              <AlertDialog.Backdrop />
              <AlertDialog.Popup data-testid="nested">
                <AlertDialog.Close data-testid="close-nested">Close</AlertDialog.Close>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        {/if}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'closed-shadow-outside'}
  <div data-testid="outside">Outside</div>
  <Dialog.Root defaultOpen modal={false} {onOpenChange}>
    <Dialog.Portal container={portalContainer}>
      <Dialog.Popup data-testid="outer" />
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'touch-outside'}
  <div>
    <button data-testid="outside">Outside</button>
    <Dialog.Root defaultOpen {modal} {onOpenChange}>
      <Dialog.Portal>
        <Dialog.Popup>Dialog</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
{:else if scenario === 'external-scroll-lock-handoff'}
  <button
    type="button"
    onclick={() => {
      const unlock = externalLock?.();
      if (unlock) {
        setTimeout(unlock, 200);
      }
      localOpen = true;
    }}
  >
    Open dialog
  </button>
  <Dialog.Root bind:open={localOpen}>
    <Dialog.Portal>
      <Dialog.Popup style={{ position: 'relative' }}>
        <Dialog.Close>Close dialog</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'external-body-lock-immediate'}
  <Dialog.Root defaultOpen>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Close>Close dialog</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'menu-detached-dialog-return-focus'}
  <Menu.Root>
    <Menu.Trigger>Open menu</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.Item nativeButton>
            {#snippet render(menuProps)}
              <Dialog.Trigger {...menuProps} handle={menuDialogHandle}>
                Open dialog
              </Dialog.Trigger>
            {/snippet}
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <Dialog.Root handle={menuDialogHandle}>
    <Dialog.Portal>
      <Dialog.Popup>Dialog content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'non-scrollable-scroll-area'}
  <div>
    <button data-testid="outside-before">Outside before</button>
    <TestDialogVariant
      variant="contained"
      rootProps={{ defaultOpen: true, modal: 'trap-focus' }}
      omitTrigger
    >
      {#snippet popupChildren()}
        <ScrollArea.Root style={{ width: '200px', height: '200px' }}>
          <ScrollArea.Viewport
            data-testid="viewport"
            style={{ width: '100%', height: '100%' }}
          >
            <div style="width: 100px; height: 100px;">Non-scrollable content</div>
          </ScrollArea.Viewport>
        </ScrollArea.Root>
      {/snippet}
    </TestDialogVariant>
    <button data-testid="outside-after">Outside after</button>
  </div>
{:else if scenario === 'close-confirmation-return-focus'}
  <Dialog.Root
    open={localOpen}
    onOpenChange={(nextOpen, eventDetails) => {
      if (!nextOpen && textValue) {
        eventDetails.cancel();
        confirmationOpen = true;
        return;
      }
      localOpen = nextOpen;
    }}
  >
    <Dialog.Trigger data-testid="trigger">Tweet</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop data-testid="backdrop" style={{ position: 'fixed', inset: 0 }} />
      <Dialog.Popup style={{ position: 'fixed', zIndex: 10 }}>
        <textarea data-testid="textarea" bind:value={textValue}></textarea>
      </Dialog.Popup>
    </Dialog.Portal>
    <AlertDialog.Root bind:open={confirmationOpen}>
      <AlertDialog.Portal>
        <AlertDialog.Popup style={{ position: 'fixed', zIndex: 20 }}>
          <AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  </Dialog.Root>
{:else if scenario === 'nonmodal-field-no-leak'}
  <div
    data-testid="surface"
    role="presentation"
    onclick={() => (confirmationOpen = true)}
    style="width: 100px; height: 100px;"
  >
    surface
  </div>
  <Dialog.Root bind:open={() => true, () => {}} modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        <textarea data-testid="nonmodal-field"></textarea>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
  <AlertDialog.Root bind:open={confirmationOpen}>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{/if}
