<script lang="ts">
  import { Popover } from '../../index.js';
  import { Tooltip } from '../../../tooltip/index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';
  import type { PopoverPositionerProps } from '../../types.js';
  import type { StyleProperties } from '../../../types/index.js';

  let {
    scenario = 'outside-portal',
    top = 0,
    keepMounted = false,
    rtl = false,
    triggerStyle = { width: 72, height: 36 },
    popupStyle = { width: 52, height: 24 },
    positionerProps = {},
    showArrow = false,
    arrowSize = 10,
  }: {
    scenario?:
      | 'outside-portal'
      | 'anchored'
      | 'disable-anchor-tracking'
      | 'custom-anchor'
      | 'tooltip-close'
      | 'transform-origin';
    top?: number;
    keepMounted?: boolean;
    rtl?: boolean;
    triggerStyle?: StyleProperties;
    popupStyle?: StyleProperties;
    positionerProps?: Partial<PopoverPositionerProps>;
    showArrow?: boolean;
    arrowSize?: number;
  } = $props();

  let customAnchor = $state<HTMLElement | null>(null);
  const testPopover = Popover.createHandle();
  let tooltipCloseOpen = $state(true);
</script>

{#if scenario === 'outside-portal'}
  <Popover.Root open>
    <Popover.Positioner />
  </Popover.Root>
{:else if scenario === 'anchored'}
  <Popover.Root open>
    <Popover.Trigger
      nativeButton={false}
      style={{ width: 100, height: 100, position: 'relative', top }}
    >
      {#snippet render(props)}
        <div {...props}>Trigger</div>
      {/snippet}
    </Popover.Trigger>
    <Popover.Portal {keepMounted}>
      <Popover.Positioner data-testid="positioner">
        <Popover.Popup style={{ width: 100, height: 100 }}>Popup</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'disable-anchor-tracking'}
  <div data-testid="scroller" style="height: 72px; overflow: auto;">
    <div style="height: 200px;">
      <Popover.Root open>
        <Popover.Trigger data-testid="trigger" nativeButton={false} style={triggerStyle}>
          {#snippet render(props)}
            <div {...props}>Trigger</div>
          {/snippet}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner data-testid="positioner" disableAnchorTracking>
            <Popover.Popup style={popupStyle}>Popup</Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  </div>
{:else if scenario === 'custom-anchor'}
  <Popover.Root open>
    <Popover.Trigger data-testid="trigger" nativeButton={false} style={{ width: 100, height: 100 }}>
      {#snippet render(props)}
        <div {...props}>Trigger</div>
      {/snippet}
    </Popover.Trigger>
    <div
      bind:this={customAnchor}
      data-testid="custom-anchor"
      style="width: 50px; height: 50px; position: relative;"
    >
      Anchor
    </div>
    <Popover.Portal keepMounted>
      <Popover.Positioner data-testid="positioner" anchor={customAnchor}>
        <Popover.Popup style={{ width: 100, height: 100 }}>Popup</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'tooltip-close'}
  <Popover.Trigger handle={testPopover} id="trigger-1" style={{ width: 100, height: 100 }}>
    Trigger
  </Popover.Trigger>
  <Popover.Root
    handle={testPopover}
    open={tooltipCloseOpen}
    triggerId="trigger-1"
    onOpenChange={(nextOpen, eventDetails) => {
      if (!nextOpen) {
        eventDetails.preventUnmountOnClose();
      }
      tooltipCloseOpen = nextOpen;
    }}
  >
    <Popover.Portal>
      <Popover.Positioner data-testid="positioner">
        <Popover.Popup data-testid="popup" style={{ width: 160, height: 120 }}>
          <Popover.Close>
            {#snippet render(popoverCloseProps)}
              <Tooltip.Root>
                <Tooltip.Trigger {...popoverCloseProps}>Close</Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Popup>Tooltip</Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            {/snippet}
          </Popover.Close>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'transform-origin'}
  {#if rtl}
    <div dir="rtl">
      <DirectionProvider direction="rtl">
        <Popover.Root open>
          <Popover.Trigger nativeButton={false} style={triggerStyle}>
            {#snippet render(props)}
              <div {...props}>Trigger</div>
            {/snippet}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner data-testid="positioner" {...positionerProps}>
              <Popover.Popup style={popupStyle}>
                {#if showArrow}
                  <Popover.Arrow style={{ width: arrowSize, height: arrowSize }} />
                {/if}
                Popup
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </DirectionProvider>
    </div>
  {:else}
    <Popover.Root open>
      <Popover.Trigger nativeButton={false} style={triggerStyle}>
        {#snippet render(props)}
          <div {...props}>Trigger</div>
        {/snippet}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner data-testid="positioner" {...positionerProps}>
          <Popover.Popup style={popupStyle}>
            {#if showArrow}
              <Popover.Arrow style={{ width: arrowSize, height: arrowSize }} />
            {/if}
            Popup
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  {/if}
{/if}
