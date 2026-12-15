<script lang="ts">
  import { PreviewCard } from '../../index.js';
  import type {
    PreviewCardPopupProps,
    PreviewCardPortalProps,
    PreviewCardPositionerProps,
    PreviewCardRootProps,
    PreviewCardTriggerProps,
  } from '../../types.js';

  type Variant = 'contained' | 'detached' | 'multiple-detached';

  interface Props {
    scenario?:
      | 'default'
      | 'controlled'
      | 'controlled-external-show'
      | 'nested-click-trigger'
      | 'nested-press-inside-end-outside'
      | 'nested-hover-trigger'
      | 'nested-partial-close'
      | 'nested-sync-close';
    variant?: Variant;
    rootProps?: Partial<PreviewCardRootProps<any>>;
    triggerProps?: Partial<PreviewCardTriggerProps<any>>;
    portalProps?: Partial<PreviewCardPortalProps>;
    positionerProps?: Partial<PreviewCardPositionerProps>;
    popupProps?: Partial<PreviewCardPopupProps>;
    onControlledChange?: (prevOpen: boolean, nextOpen: boolean) => void;
    onActions?: (actions: { close: () => void; unmount: () => void }) => void;
  }

  let {
    scenario = 'default',
    variant = 'contained',
    rootProps = {},
    triggerProps = {},
    portalProps = {},
    positionerProps = {},
    popupProps = {},
    onControlledChange,
    onActions,
  }: Props = $props();

  const detachedHandle = PreviewCard.createHandle();

  let controlledOpen = $state(false);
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
    if (scenario === 'controlled' || scenario === 'controlled-external-show') {
      return {
        ...rootProps,
        open: controlledOpen,
        onOpenChange: handleControlledOpenChange,
      };
    }
    return rootProps;
  });
</script>

{#if scenario === 'default' || scenario === 'controlled' || scenario === 'controlled-external-show'}
  {#if scenario === 'controlled-external-show'}
    <button type="button" onclick={() => (controlledOpen = true)}>Show</button>
  {/if}
  {#if variant === 'contained'}
    <PreviewCard.Root bind:this={rootInstance} {...effectiveRootProps}>
      <PreviewCard.Trigger href="#" data-testid="trigger" {...triggerProps}>
        Link
      </PreviewCard.Trigger>
      <PreviewCard.Portal {...portalProps}>
        <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
          <PreviewCard.Popup data-testid="popup" {...popupProps}>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  {:else if variant === 'detached'}
    <PreviewCard.Trigger href="#" data-testid="trigger" handle={detachedHandle} {...triggerProps}>
      Link
    </PreviewCard.Trigger>
    <PreviewCard.Root bind:this={rootInstance} handle={detachedHandle} {...effectiveRootProps}>
      <PreviewCard.Portal {...portalProps}>
        <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
          <PreviewCard.Popup data-testid="popup" {...popupProps}>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  {:else}
    <PreviewCard.Trigger href="#" data-testid="trigger" handle={detachedHandle} {...triggerProps}>
      Link
    </PreviewCard.Trigger>
    <PreviewCard.Trigger href="#" data-testid="trigger-2" handle={detachedHandle}>
      Link another
    </PreviewCard.Trigger>
    <PreviewCard.Root bind:this={rootInstance} handle={detachedHandle} {...effectiveRootProps}>
      <PreviewCard.Portal {...portalProps}>
        <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
          <PreviewCard.Popup data-testid="popup" {...popupProps}>Content</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  {/if}
{:else if scenario === 'nested-click-trigger'}
  <PreviewCard.Root defaultOpen>
    <PreviewCard.Trigger href="#">Parent</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="parent-popup">
          <PreviewCard.Root>
            <PreviewCard.Trigger href="#">Child</PreviewCard.Trigger>
            <PreviewCard.Portal>
              <PreviewCard.Positioner>
                <PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
              </PreviewCard.Positioner>
            </PreviewCard.Portal>
          </PreviewCard.Root>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if scenario === 'nested-press-inside-end-outside'}
  <div>
    <button type="button" data-testid="outside">Outside</button>
    <PreviewCard.Root defaultOpen>
      <PreviewCard.Trigger href="#">Parent</PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner>
          <PreviewCard.Popup data-testid="parent-popup">
            <PreviewCard.Root defaultOpen>
              <PreviewCard.Trigger href="#">Child</PreviewCard.Trigger>
              <PreviewCard.Portal>
                <PreviewCard.Positioner>
                  <PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
                </PreviewCard.Positioner>
              </PreviewCard.Portal>
            </PreviewCard.Root>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  </div>
{:else if scenario === 'nested-hover-trigger'}
  <PreviewCard.Root defaultOpen>
    <PreviewCard.Trigger href="#">Parent</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner data-testid="parent-positioner">
        <PreviewCard.Popup data-testid="parent-popup">
          <div>Parent content</div>
          <PreviewCard.Root>
            <PreviewCard.Trigger href="#" data-testid="child-trigger">Child</PreviewCard.Trigger>
            <PreviewCard.Portal>
              <PreviewCard.Positioner>
                <PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
              </PreviewCard.Positioner>
            </PreviewCard.Portal>
          </PreviewCard.Root>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if scenario === 'nested-partial-close'}
  <PreviewCard.Root defaultOpen>
    <PreviewCard.Trigger href="#" data-testid="parent-trigger">Parent</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="parent-popup">
          <div>Parent content</div>
          <PreviewCard.Root>
            <PreviewCard.Trigger href="#" data-testid="child-trigger">Child</PreviewCard.Trigger>
            <PreviewCard.Portal>
              <PreviewCard.Positioner>
                <PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
              </PreviewCard.Positioner>
            </PreviewCard.Portal>
          </PreviewCard.Root>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if scenario === 'nested-sync-close'}
  <PreviewCard.Root>
    <PreviewCard.Trigger href="#" data-testid="parent-trigger">Parent</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="parent-popup">
          <div>Parent content</div>
          <PreviewCard.Root>
            <PreviewCard.Trigger href="#" data-testid="child-trigger">Child</PreviewCard.Trigger>
            <PreviewCard.Portal>
              <PreviewCard.Positioner>
                <PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
              </PreviewCard.Positioner>
            </PreviewCard.Portal>
          </PreviewCard.Root>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{/if}
