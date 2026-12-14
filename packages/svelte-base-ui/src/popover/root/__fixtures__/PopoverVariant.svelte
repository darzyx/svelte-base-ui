<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Popover } from '../../index.js';
  import type {
    PopoverPortalProps,
    PopoverPopupProps,
    PopoverPositionerProps,
    PopoverRootActions,
    PopoverRootProps,
    PopoverTriggerProps,
  } from '../../types.js';

  export type PopoverVariantMode = 'contained' | 'detached' | 'multiple-detached';

  let {
    mode = 'contained',
    rootProps = {},
    triggerProps = {},
    portalProps = {},
    positionerProps = {},
    popupProps = {},
    triggerPlacement = 'before-content',
    afterTrigger,
    portalExtra,
    popupChildren,
    triggerText = 'Toggle',
    onActions,
  }: {
    mode?: PopoverVariantMode;
    rootProps?: Omit<PopoverRootProps<any>, 'children'>;
    triggerProps?: Omit<PopoverTriggerProps<any>, 'children'>;
    portalProps?: Omit<PopoverPortalProps, 'children'>;
    positionerProps?: Omit<PopoverPositionerProps, 'children'>;
    popupProps?: Omit<PopoverPopupProps, 'children'>;
    triggerPlacement?: 'before-content' | 'after-content';
    afterTrigger?: Snippet;
    portalExtra?: Snippet;
    popupChildren?: Snippet;
    triggerText?: string;
    onActions?: (actions: PopoverRootActions | null) => void;
  } = $props();

  const handle = Popover.createHandle();
  let rootInstance = $state<PopoverRootActions | null>(null);

  $effect(() => {
    onActions?.(rootInstance);
  });
</script>

{#snippet portalBlock()}
  <Popover.Portal {...portalProps}>
    {@render portalExtra?.()}
    <Popover.Positioner data-testid="positioner" {...positionerProps}>
      <Popover.Popup data-testid="popover-popup" {...popupProps}>
        {#if popupChildren}
          {@render popupChildren()}
        {:else}
          Content
        {/if}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
{/snippet}

{#if mode === 'contained'}
  <Popover.Root bind:this={rootInstance} {...rootProps}>
    {#if triggerPlacement === 'before-content'}
      <Popover.Trigger data-testid="trigger" {...triggerProps}>{triggerText}</Popover.Trigger>
      {@render afterTrigger?.()}
      {@render portalBlock()}
    {:else}
      {@render portalBlock()}
      <Popover.Trigger data-testid="trigger" {...triggerProps}>{triggerText}</Popover.Trigger>
      {@render afterTrigger?.()}
    {/if}
  </Popover.Root>
{:else if mode === 'detached'}
  {#if triggerPlacement === 'before-content'}
    <Popover.Trigger data-testid="trigger" {handle} {...triggerProps}>
      {triggerText}
    </Popover.Trigger>
    {@render afterTrigger?.()}
  {/if}
  <Popover.Root bind:this={rootInstance} {...rootProps} {handle}>
    {@render portalBlock()}
  </Popover.Root>
  {#if triggerPlacement === 'after-content'}
    <Popover.Trigger data-testid="trigger" {handle} {...triggerProps}>
      {triggerText}
    </Popover.Trigger>
    {@render afterTrigger?.()}
  {/if}
{:else}
  {#if triggerPlacement === 'before-content'}
    <Popover.Trigger data-testid="trigger" {handle} {...triggerProps}>
      {triggerText}
    </Popover.Trigger>
    {@render afterTrigger?.()}
    <Popover.Trigger data-testid="trigger-2" {handle}>Toggle another</Popover.Trigger>
  {/if}
  <Popover.Root bind:this={rootInstance} {...rootProps} {handle}>
    {@render portalBlock()}
  </Popover.Root>
  {#if triggerPlacement === 'after-content'}
    <Popover.Trigger data-testid="trigger" {handle} {...triggerProps}>
      {triggerText}
    </Popover.Trigger>
    {@render afterTrigger?.()}
    <Popover.Trigger data-testid="trigger-2" {handle}>Toggle another</Popover.Trigger>
  {/if}
{/if}
