<script lang="ts">
  import { Popover, type PopoverRootChangeEventDetails } from '../index.js';

  export interface PopoverTestHostProps {
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
    onPopupButtonClick?: () => void;
    positionerZIndex?: number;
    keepMounted?: boolean;
    onRootInstance?: (inst: { close: () => void; unmount: () => void } | null) => void;
    onBoundOpen?: (val: boolean | undefined) => void;
    useBind?: boolean;
    preventTriggerBaseUI?: boolean;
  }

  let {
    defaultOpen = false,
    onOpenChange,
    onPopupButtonClick,
    positionerZIndex = 20,
    keepMounted = false,
    onRootInstance,
    onBoundOpen,
    useBind = false,
    preventTriggerBaseUI = false,
  }: PopoverTestHostProps = $props();

  let boundOpen = $state<boolean | undefined>(undefined);
  let rootInstance = $state<any>(null);

  $effect(() => {
    onRootInstance?.(rootInstance);
  });

  $effect(() => {
    onBoundOpen?.(boundOpen);
  });
</script>

{#snippet innerContent()}
  <Popover.Trigger
    data-testid="trigger"
    style="width: 120px; height: 40px;"
    onclick={(e) => {
      if (preventTriggerBaseUI) {
        e.preventBaseUIHandler();
      }
    }}
  >
    Open Popover
  </Popover.Trigger>
  <Popover.Portal {keepMounted}>
    <Popover.Positioner
      data-testid="positioner"
      side="bottom"
      sideOffset={8}
      style={(state) => ({ zIndex: state.open ? positionerZIndex : 1 })}
    >
      <Popover.Popup data-testid="popup">
        <Popover.Title data-testid="title">Popover Title</Popover.Title>
        <Popover.Description data-testid="description">Popover Description</Popover.Description>
        <button data-testid="inside-action" onclick={onPopupButtonClick}>Inside Action</button>
        <Popover.Close data-testid="close">Close</Popover.Close>
        <Popover.Arrow data-testid="arrow" />
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
{/snippet}

{#if useBind}
  <Popover.Root bind:this={rootInstance} bind:open={boundOpen} {defaultOpen} {onOpenChange}>
    {@render innerContent()}
  </Popover.Root>
{:else}
  <Popover.Root bind:this={rootInstance} {defaultOpen} {onOpenChange}>
    {@render innerContent()}
  </Popover.Root>
{/if}
