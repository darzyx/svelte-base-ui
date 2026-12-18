<script lang="ts">
  import { Tooltip } from '../../index.js';
  import type {
    TooltipPopupProps,
    TooltipPortalProps,
    TooltipPositionerProps,
    TooltipRootChangeEventDetails,
    TooltipRootProps,
    TooltipTriggerProps,
  } from '../../types.js';

  type Variant = 'contained' | 'detached' | 'multiple-detached';

  interface Props {
    scenario?:
      | 'default'
      | 'controlled'
      | 'toggle-disabled'
      | 'prevent-unmount-remount'
      | 'spaced-triggers'
      | 'anim-instant-adjacent'
      | 'anim-unmount-exiting'
      | 'anim-opacity-no-transition'
      | 'track-cursor'
      | 'track-cursor-disable'
      | 'hoverable-popup';
    variant?: Variant;
    showTrigger?: boolean;
    rootProps?: Partial<TooltipRootProps<any>>;
    triggerProps?: Partial<TooltipTriggerProps<any>>;
    portalProps?: Partial<TooltipPortalProps>;
    positionerProps?: Partial<TooltipPositionerProps>;
    popupProps?: Partial<TooltipPopupProps>;
    onControlledChange?: (prevOpen: boolean, nextOpen: boolean) => void;
    onActions?: (actions: { close: () => void; unmount: () => void }) => void;
    disableHoverablePopup?: boolean | undefined;
  }

  let {
    scenario = 'default',
    variant = 'contained',
    showTrigger = true,
    rootProps = {},
    triggerProps = {},
    portalProps = {},
    positionerProps = {},
    popupProps = {},
    onControlledChange,
    onActions,
    disableHoverablePopup,
  }: Props = $props();

  const detachedHandle = Tooltip.createHandle();
  const remountHandle = Tooltip.createHandle();
  const spacedHandle = Tooltip.createHandle();

  let controlledOpen = $state(false);
  let dynamicDisabled = $state(false);
  let showRoot = $state(true);
  let remountOpen = $state(false);
  let preventNextUnmount = true;
  let trackCursorAxis = $state<'none' | 'x'>('x');

  let rootInstance: { close: () => void; unmount: () => void } | undefined = $state(undefined);

  $effect.pre(() => {
    if (rootInstance && onActions) {
      onActions({
        close: () => rootInstance?.close(),
        unmount: () => rootInstance?.unmount(),
      });
    }
  });

  function handleControlledOpenChange(nextOpen: boolean) {
    onControlledChange?.(controlledOpen, nextOpen);
    controlledOpen = nextOpen;
  }

  const effectiveRootProps = $derived.by(() => {
    if (scenario === 'controlled') {
      return {
        ...rootProps,
        open: controlledOpen,
        onOpenChange: handleControlledOpenChange,
      };
    }
    if (scenario === 'toggle-disabled') {
      return {
        ...rootProps,
        defaultOpen: true,
        disabled: dynamicDisabled,
      };
    }
    return rootProps;
  });
</script>

{#if scenario === 'default' || scenario === 'controlled' || scenario === 'toggle-disabled'}
  {#if variant === 'contained'}
    <Tooltip.Root bind:this={rootInstance} {...effectiveRootProps}>
      {#if showTrigger}
        <Tooltip.Trigger data-testid="trigger" {...triggerProps}>Toggle</Tooltip.Trigger>
      {/if}
      <Tooltip.Portal {...portalProps}>
        <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
          <Tooltip.Popup data-testid="popup" {...popupProps}>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {:else if variant === 'detached'}
    {#if showTrigger}
      <Tooltip.Trigger data-testid="trigger" handle={detachedHandle} {...triggerProps}>
        Toggle
      </Tooltip.Trigger>
    {/if}
    <Tooltip.Root bind:this={rootInstance} handle={detachedHandle} {...effectiveRootProps}>
      <Tooltip.Portal {...portalProps}>
        <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
          <Tooltip.Popup data-testid="popup" {...popupProps}>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {:else}
    {#if showTrigger}
      <Tooltip.Trigger data-testid="trigger" handle={detachedHandle} {...triggerProps}>
        Toggle
      </Tooltip.Trigger>
    {/if}
    <Tooltip.Trigger data-testid="trigger-2" handle={detachedHandle}>
      Toggle another
    </Tooltip.Trigger>
    <Tooltip.Root bind:this={rootInstance} handle={detachedHandle} {...effectiveRootProps}>
      <Tooltip.Portal {...portalProps}>
        <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
          <Tooltip.Popup data-testid="popup" {...popupProps}>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {/if}
  {#if scenario === 'toggle-disabled'}
    <button
      data-testid="disabled"
      type="button"
      onclick={() => {
        dynamicDisabled = true;
      }}
    >
      Disable
    </button>
  {/if}
{:else if scenario === 'prevent-unmount-remount'}
  <Tooltip.Trigger handle={remountHandle} id="trigger" delay={0}>Toggle</Tooltip.Trigger>
  <button type="button" onclick={() => remountHandle.open('trigger')}>Open tooltip</button>
  <button type="button" onclick={() => remountHandle.close()}>Close tooltip</button>
  <button type="button" onclick={() => (showRoot = false)}>Unmount root</button>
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
    <Tooltip.Root
      handle={remountHandle}
      defaultOpen={remountOpen}
      defaultTriggerId="trigger"
      onOpenChange={(open: boolean, details: TooltipRootChangeEventDetails) => {
        if (!open && preventNextUnmount) {
          preventNextUnmount = false;
          details.preventUnmountOnClose();
        }
      }}
    >
      <Tooltip.Portal>
        <Tooltip.Positioner data-testid="positioner">
          <Tooltip.Popup>Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  {/if}
{:else if scenario === 'spaced-triggers'}
  <Tooltip.Provider timeout={400}>
    <div style="display: flex; gap: 32px;">
      <Tooltip.Trigger handle={spacedHandle} delay={0}>Trigger 1</Tooltip.Trigger>
      <Tooltip.Trigger handle={spacedHandle} delay={0}>Trigger 2</Tooltip.Trigger>
      <Tooltip.Trigger handle={spacedHandle} delay={0}>Trigger 3</Tooltip.Trigger>
    </div>
    <Tooltip.Root handle={spacedHandle}>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="popup">Tooltip Content</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'anim-instant-adjacent'}
  {@html `<style>
    .tt-anim-1 {
      transition: opacity 10s;
    }
    .tt-anim-1[data-starting-style],
    .tt-anim-1[data-ending-style] {
      opacity: 0;
    }
    .tt-anim-1[data-instant] {
      transition: none;
    }
  </style>`}
  <div style="padding: 80px; display: flex; gap: 40px;">
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger data-testid="trigger-1" delay={0}>First</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup class="tt-anim-1" data-testid="popup-1">First tooltip</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger data-testid="trigger-2" delay={0}>Second</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup class="tt-anim-1" data-testid="popup-2">Second tooltip</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  </div>
{:else if scenario === 'anim-unmount-exiting'}
  {@html `<style>
    .tt-anim-2[data-ending-style] {
      transition: opacity 10s;
      opacity: 0;
    }
    .tt-anim-2[data-instant] {
      transition: none;
    }
  </style>`}
  <div style="padding: 80px; display: flex; gap: 40px;">
    <Tooltip.Provider timeout={30000}>
      {#each ['First', 'Second'] as name, index (name)}
        <Tooltip.Root onOpenChange={index === 0 ? rootProps.onOpenChange : undefined}>
          <Tooltip.Trigger data-testid={`trigger-${index + 1}`} delay={0}>{name}</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner>
              <Tooltip.Popup class="tt-anim-2" data-testid={`popup-${index + 1}`}>
                {name} tooltip
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      {/each}
    </Tooltip.Provider>
  </div>
{:else if scenario === 'anim-opacity-no-transition'}
  {@html `<style>
    .tt-anim-3 {
      transition: opacity 200ms;
      opacity: 1;
    }
  </style>`}
  <div style="padding: 80px;">
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="trigger" delay={0}>Trigger</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup class="tt-anim-3" data-testid="popup">Tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{:else if scenario === 'track-cursor'}
  <div style="padding-top: 100px; padding-left: 40px;">
    <Tooltip.Root trackCursorAxis="x">
      <Tooltip.Trigger delay={100} style="width: 300px; height: 40px;">Trigger</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner data-testid="positioner" side="bottom">
          <Tooltip.Popup style="width: 40px; height: 20px;">Tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{:else if scenario === 'track-cursor-disable'}
  <div style="padding-top: 100px; padding-left: 40px;">
    <button type="button" onclick={() => (trackCursorAxis = 'none')}>Disable tracking</button>
    <Tooltip.Root {trackCursorAxis}>
      <Tooltip.Trigger delay={100} style="width: 300px; height: 40px;">Trigger</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner data-testid="positioner" side="bottom">
          <Tooltip.Popup style="width: 40px; height: 20px;">Tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{:else if scenario === 'hoverable-popup'}
  <div style="padding-top: 100px; padding-left: 100px;">
    <Tooltip.Root {disableHoverablePopup}>
      <Tooltip.Trigger delay={0} closeDelay={0} style="width: 120px; height: 40px;">
        Trigger
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner data-testid="positioner" side="bottom" sideOffset={0}>
          <Tooltip.Popup data-testid="popup" style="width: 120px; height: 40px;">
            Content
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
    <button type="button">Outside</button>
  </div>
{/if}
