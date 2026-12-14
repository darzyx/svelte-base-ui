<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Dialog } from '../../index.js';
  import { Menu } from '../../../menu/index.js';

  export type TriggerVariant = 'contained' | 'detached' | 'multiple-detached';

  interface Props {
    variant: TriggerVariant;
    rootProps?: Record<string, any> | undefined;
    triggerProps?: Record<string, any> | undefined;
    portalProps?: Record<string, any> | undefined;
    popupProps?: Record<string, any> | undefined;
    omitTrigger?: boolean | undefined;
    includeBackdrop?: boolean | undefined;
    wrapTriggerInMenuItem?: boolean | undefined;
    triggerLabel?: string | undefined;
    popupChildren?: Snippet | undefined;
  }

  let {
    variant,
    rootProps = {},
    triggerProps = {},
    portalProps = {},
    popupProps = {},
    omitTrigger = false,
    includeBackdrop = false,
    wrapTriggerInMenuItem = false,
    triggerLabel = 'Open',
    popupChildren,
  }: Props = $props();

  const dialogHandle = Dialog.createHandle();

  const effectiveRootProps = $derived(
    variant === 'contained' ? rootProps : { ...rootProps, handle: dialogHandle },
  );
</script>

{#if variant === 'detached' || variant === 'multiple-detached'}
  {#if wrapTriggerInMenuItem}
    <Menu.Item closeOnClick={false} nativeButton>
      {#snippet render(menuProps)}
        <Dialog.Trigger
          data-testid="trigger"
          {...triggerProps}
          {...menuProps}
          handle={dialogHandle}
        >
          {triggerLabel}
        </Dialog.Trigger>
      {/snippet}
    </Menu.Item>
  {:else}
    <Dialog.Trigger data-testid="trigger" {...triggerProps} handle={dialogHandle}>
      {triggerLabel}
    </Dialog.Trigger>
  {/if}
  {#if variant === 'multiple-detached'}
    <Dialog.Trigger data-testid="trigger-2" handle={dialogHandle}>
      Open another
    </Dialog.Trigger>
  {/if}
{/if}

<Dialog.Root {...effectiveRootProps}>
  {#if variant === 'contained' && !omitTrigger}
    {#if wrapTriggerInMenuItem}
      <Menu.Item closeOnClick={false} nativeButton>
        {#snippet render(menuProps)}
          <Dialog.Trigger data-testid="trigger" {...triggerProps} {...menuProps}>
            {triggerLabel}
          </Dialog.Trigger>
        {/snippet}
      </Menu.Item>
    {:else}
      <Dialog.Trigger data-testid="trigger" {...triggerProps}>
        {triggerLabel}
      </Dialog.Trigger>
    {/if}
  {/if}
  <Dialog.Portal {...portalProps}>
    {#if includeBackdrop}
      <Dialog.Backdrop
        data-testid="backdrop"
        style={{ position: 'fixed', zIndex: 10, inset: 0 }}
      />
    {/if}
    <Dialog.Popup
      data-testid="dialog-popup"
      style={{ position: 'fixed', zIndex: 10 }}
      {...popupProps}
    >
      {#if popupChildren}
        {@render popupChildren()}
      {:else}
        <p>Dialog content</p>
        <Dialog.Close>Close</Dialog.Close>
      {/if}
    </Dialog.Popup>
  </Dialog.Portal>
</Dialog.Root>
