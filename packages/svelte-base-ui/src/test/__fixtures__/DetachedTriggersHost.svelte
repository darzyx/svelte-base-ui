<script lang="ts">
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  export type DetachedTriggersKind =
    | 'dialog'
    | 'alert-dialog'
    | 'popover'
    | 'tooltip'
    | 'preview-card'
    | 'menu';

  let {
    kind,
    mode = 'detached',
    handle,
    rootProps = {},
    triggerProps = {},
    rootMounted = true,
    rootFirst = false,
  }: {
    kind: DetachedTriggersKind;
    mode?: 'contained' | 'detached';
    handle?: any;
    rootProps?: Record<string, any>;
    triggerProps?: Record<string, any>;
    rootMounted?: boolean;
    rootFirst?: boolean;
  } = $props();

  const detached = $derived(mode === 'detached');
  const rootWithoutControlled = $derived.by(() => {
    const { open: _o, triggerId: _t, ...rest } = rootProps;
    return rest;
  });
  const hasControlledOpen = $derived(rootProps.open !== undefined);
  const hasControlledTriggerId = $derived(rootProps.triggerId !== undefined);
</script>

{#snippet renderTriggers()}
  {#if kind === 'dialog'}
    <Dialog.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </Dialog.Trigger>
    <Dialog.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </Dialog.Trigger>
  {:else if kind === 'alert-dialog'}
    <AlertDialog.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </AlertDialog.Trigger>
    <AlertDialog.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </AlertDialog.Trigger>
  {:else if kind === 'popover'}
    <Popover.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </Popover.Trigger>
    <Popover.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </Popover.Trigger>
  {:else if kind === 'tooltip'}
    <Tooltip.Trigger
      delay={0}
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </Tooltip.Trigger>
    <Tooltip.Trigger
      delay={0}
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </Tooltip.Trigger>
  {:else if kind === 'preview-card'}
    <PreviewCard.Trigger
      href="#1"
      delay={0}
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </PreviewCard.Trigger>
    <PreviewCard.Trigger
      href="#2"
      delay={0}
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </PreviewCard.Trigger>
  {:else if kind === 'menu'}
    <Menu.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-1"
      data-testid="trigger-1"
      payload={1}
    >
      Trigger 1
    </Menu.Trigger>
    <Menu.Trigger
      {...triggerProps}
      handle={detached ? handle : undefined}
      id="trigger-2"
      data-testid="trigger-2"
      payload={2}
    >
      Trigger 2
    </Menu.Trigger>
  {/if}
{/snippet}

{#snippet renderRoot()}
  {#if rootMounted}
    {#if kind === 'dialog'}
      <Dialog.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <Dialog.Portal>
            <Dialog.Popup data-testid="popup">
              <span data-testid="content">{String(payload)}</span>
              <Dialog.Close>Close popup</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        {/snippet}
      </Dialog.Root>
    {:else if kind === 'alert-dialog'}
      <AlertDialog.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <AlertDialog.Portal>
            <AlertDialog.Popup data-testid="popup">
              <span data-testid="content">{String(payload)}</span>
              <AlertDialog.Close>Close popup</AlertDialog.Close>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        {/snippet}
      </AlertDialog.Root>
    {:else if kind === 'popover'}
      <Popover.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <Popover.Portal>
            <Popover.Positioner data-testid="positioner">
              <Popover.Popup data-testid="popup">
                <span data-testid="content">{String(payload)}</span>
                <Popover.Close>Close popup</Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        {/snippet}
      </Popover.Root>
    {:else if kind === 'tooltip'}
      <Tooltip.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <Tooltip.Portal>
            <Tooltip.Positioner data-testid="positioner">
              <Tooltip.Popup data-testid="popup">
                <span data-testid="content">{String(payload)}</span>
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        {/snippet}
      </Tooltip.Root>
    {:else if kind === 'preview-card'}
      <PreviewCard.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <PreviewCard.Portal>
            <PreviewCard.Positioner data-testid="positioner">
              <PreviewCard.Popup data-testid="popup">
                <span data-testid="content">{String(payload)}</span>
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        {/snippet}
      </PreviewCard.Root>
    {:else if kind === 'menu'}
      <Menu.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? rootProps.open : undefined}
        triggerId={hasControlledTriggerId ? rootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload">{payload === undefined ? 'No payload' : String(payload)}</span>
          <Menu.Portal>
            <Menu.Positioner data-testid="positioner">
              <Menu.Popup data-testid="popup">
                <Menu.Item data-testid="content">{String(payload)}</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        {/snippet}
      </Menu.Root>
    {/if}
  {/if}
{/snippet}

{#if !detached}
  {@render renderRoot()}
{:else if rootFirst}
  {@render renderRoot()}
  {@render renderTriggers()}
{:else}
  {@render renderTriggers()}
  {@render renderRoot()}
{/if}
