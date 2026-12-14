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
    triggerCount = 2,
    rootProps = {},
    triggerProps = {},
    positionerProps = {},
    rootMounted = true,
    rootFirst = false,
    withViewport = false,
    nesting = 0,
    programmaticControls = false,
  }: {
    kind: DetachedTriggersKind;
    mode?: 'contained' | 'detached';
    handle?: any;
    triggerCount?: number;
    rootProps?: Record<string, any>;
    triggerProps?: Record<string, any>;
    positionerProps?: Record<string, any>;
    rootMounted?: boolean;
    rootFirst?: boolean;
    withViewport?: boolean;
    nesting?: number;
    programmaticControls?: boolean;
  } = $props();

  let progOpen = $state(false);
  let progTriggerId = $state<string | null>(null);

  const detached = $derived(mode === 'detached');
  const triggerNumbers = $derived(Array.from({ length: triggerCount }, (_, i) => i + 1));

  const effectiveRootProps = $derived.by(() => {
    if (!programmaticControls) {
      return rootProps;
    }
    return {
      ...rootProps,
      open: progOpen,
      triggerId: progTriggerId,
      onOpenChange(nextOpen: boolean, details: { trigger?: Element }) {
        progTriggerId = details.trigger?.id ?? null;
        progOpen = nextOpen;
        rootProps.onOpenChange?.(nextOpen, details);
      },
    };
  });

  const rootWithoutControlled = $derived.by(() => {
    const { open: _o, triggerId: _t, ...rest } = effectiveRootProps;
    return rest;
  });
  const hasControlledOpen = $derived(effectiveRootProps.open !== undefined);
  const hasControlledTriggerId = $derived(effectiveRootProps.triggerId !== undefined);
</script>

{#snippet renderTriggers()}
  {#each triggerNumbers as num (num)}
    {#if kind === 'dialog'}
      <Dialog.Trigger
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </Dialog.Trigger>
    {:else if kind === 'alert-dialog'}
      <AlertDialog.Trigger
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </AlertDialog.Trigger>
    {:else if kind === 'popover'}
      <Popover.Trigger
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </Popover.Trigger>
    {:else if kind === 'tooltip'}
      <Tooltip.Trigger
        delay={0}
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </Tooltip.Trigger>
    {:else if kind === 'preview-card'}
      <PreviewCard.Trigger
        href={`#${num}`}
        delay={0}
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </PreviewCard.Trigger>
    {:else if kind === 'menu'}
      <Menu.Trigger
        {...triggerProps}
        handle={detached ? handle : undefined}
        id={`trigger-${num}`}
        data-testid={`trigger-${num}`}
        payload={num}
      >
        {`Trigger ${num}`}
      </Menu.Trigger>
    {/if}
  {/each}
{/snippet}

{#snippet renderRoot()}
  {#if rootMounted}
    {#if kind === 'dialog'}
      <Dialog.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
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
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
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
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
          <Popover.Portal>
            <Popover.Positioner data-testid="positioner" {...positionerProps}>
              <Popover.Popup data-testid="popup">
                {#if withViewport}
                  <Popover.Viewport>
                    <span data-testid="content">{String(payload)}</span>
                    <Popover.Close>Close popup</Popover.Close>
                  </Popover.Viewport>
                {:else}
                  <span data-testid="content">{String(payload)}</span>
                  <Popover.Close>Close popup</Popover.Close>
                {/if}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        {/snippet}
      </Popover.Root>
    {:else if kind === 'tooltip'}
      <Tooltip.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
          <Tooltip.Portal>
            <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
              <Tooltip.Popup data-testid="popup">
                {#if withViewport}
                  <Tooltip.Viewport>
                    <span data-testid="content">{String(payload)}</span>
                  </Tooltip.Viewport>
                {:else}
                  <span data-testid="content">{String(payload)}</span>
                {/if}
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        {/snippet}
      </Tooltip.Root>
    {:else if kind === 'preview-card'}
      <PreviewCard.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
          <PreviewCard.Portal>
            <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
              <PreviewCard.Popup data-testid="popup">
                {#if withViewport}
                  <PreviewCard.Viewport>
                    <span data-testid="content">{String(payload)}</span>
                  </PreviewCard.Viewport>
                {:else}
                  <span data-testid="content">{String(payload)}</span>
                {/if}
              </PreviewCard.Popup>
            </PreviewCard.Positioner>
          </PreviewCard.Portal>
        {/snippet}
      </PreviewCard.Root>
    {:else if kind === 'menu'}
      <Menu.Root
        handle={detached ? handle : undefined}
        open={hasControlledOpen ? effectiveRootProps.open : undefined}
        triggerId={hasControlledTriggerId ? effectiveRootProps.triggerId : undefined}
        {...rootWithoutControlled}
      >
        {#snippet children({ payload })}
          {#if !detached}{@render renderTriggers()}{/if}
          <span data-testid="root-payload"
            >{payload === undefined ? 'No payload' : String(payload)}</span
          >
          <Menu.Portal>
            <Menu.Positioner data-testid="positioner" {...positionerProps}>
              <Menu.Popup data-testid="popup">
                {#if withViewport}
                  <Menu.Viewport>
                    <Menu.Item data-testid="content">{String(payload)}</Menu.Item>
                  </Menu.Viewport>
                {:else}
                  <Menu.Item data-testid="content">{String(payload)}</Menu.Item>
                {/if}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        {/snippet}
      </Menu.Root>
    {/if}
  {/if}
{/snippet}

{#snippet wrappedTriggers(depth: number)}
  {#if depth > 0}
    <div data-nesting={depth}>
      {@render wrappedTriggers(depth - 1)}
    </div>
  {:else}
    {@render renderTriggers()}
  {/if}
{/snippet}

<div style={programmaticControls ? 'margin: 50px;' : undefined}>
  {#if !detached}
    {@render renderRoot()}
  {:else if rootFirst}
    {@render renderRoot()}
    {@render wrappedTriggers(nesting)}
  {:else}
    {@render wrappedTriggers(nesting)}
    {@render renderRoot()}
  {/if}

  {#if programmaticControls}
    <button
      type="button"
      onclick={() => {
        progOpen = true;
        progTriggerId = 'trigger-1';
      }}
    >
      Open Trigger 1
    </button>
    <button
      type="button"
      onclick={() => {
        progOpen = true;
        progTriggerId = 'trigger-2';
      }}
    >
      Open Trigger 2
    </button>
    <button type="button" onclick={() => (progOpen = false)}> Close externally </button>
  {/if}
</div>
