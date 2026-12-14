<script lang="ts">
  import { Popover, type PopoverRootChangeEventDetails } from '../index.js';

  interface Props {
    defaultOpen?: boolean;
    modal?: boolean | 'trap-focus';
    showClose?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    keepMounted?: boolean;
    animateExit?: boolean;
    onOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onRootInstance?: (inst: { close: () => void; unmount: () => void } | null) => void;
  }

  let {
    defaultOpen = false,
    modal = false,
    showClose = true,
    openOnHover = false,
    delay = 0,
    closeDelay = 0,
    keepMounted = false,
    animateExit = false,
    onOpenChange,
    onOpenChangeComplete,
    onRootInstance,
  }: Props = $props();

  let rootInstance = $state<any>(null);

  $effect(() => {
    onRootInstance?.(rootInstance);
  });
</script>

{#if animateExit}
  <style>
    .animated-popup {
      transition: opacity 150ms ease;
      opacity: 1;
    }
    .animated-popup[data-ending-style] {
      opacity: 0;
    }
  </style>
{/if}

<div style="padding: 80px;">
  <button type="button" data-testid="before">Before</button>
  <input type="text" data-testid="unrelated-input" aria-label="Unrelated" />
  <Popover.Root
    bind:this={rootInstance}
    {defaultOpen}
    {modal}
    {onOpenChange}
    {onOpenChangeComplete}
  >
    <Popover.Trigger
      data-testid="trigger"
      {openOnHover}
      {delay}
      {closeDelay}
      style="width: 120px; height: 40px;"
    >
      Toggle
    </Popover.Trigger>
    <Popover.Portal {keepMounted}>
      <Popover.Backdrop data-testid="backdrop" />
      <Popover.Positioner data-testid="positioner" side="bottom" sideOffset={8}>
        <Popover.Popup
          data-testid="popup"
          class={animateExit ? 'animated-popup' : undefined}
        >
          <button type="button" data-testid="inside-action">Inside Action</button>
          {#if showClose}
            <Popover.Close data-testid="close">Close</Popover.Close>
          {/if}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <button type="button" data-testid="after">After</button>
</div>
