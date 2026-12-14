<script lang="ts">
  import { FloatingRootStore } from '../index.js';
  import CreateDismissInteractionChild from './CreateDismissInteractionChild.svelte';
  import CreateDismissNestedDialogHost from './CreateDismissNestedDialogHost.svelte';

  interface Props {
    scenario:
      | 'owner-unmount'
      | 'nested-popovers'
      | 'bubbles-outside'
      | 'bubbles-escape'
      | 'capture-overlay'
      | 'diff-portals';
    interactionMounted?: boolean;
    outsidePress?: boolean;
    modal?: [boolean, boolean] | null;
    outerBubbles?: boolean | { escapeKey?: boolean; outsidePress?: boolean };
    innerBubbles?: boolean | { escapeKey?: boolean; outsidePress?: boolean };
  }

  let {
    scenario,
    interactionMounted = true,
    outsidePress = false,
    modal = [true, true],
    outerBubbles,
    innerBubbles,
  }: Props = $props();

  let open = $state(true);
  let floatingEl = $state.raw<HTMLElement | null>(null);
  let otherContainer = $state.raw<HTMLDivElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      open = next;
    },
  });

  $effect(() => {
    rootStore.setFloatingElement(floatingEl);
  });
</script>

{#if scenario === 'owner-unmount'}
  {#if open}
    <div role="tooltip" bind:this={floatingEl}>
      {#if interactionMounted}
        <CreateDismissInteractionChild store={rootStore} {outsidePress} />
      {/if}
    </div>
  {/if}
{:else if scenario === 'nested-popovers'}
  <CreateDismissNestedDialogHost
    kind="nested-popover"
    id="popover-1"
    modal={modal ? modal[0] : true}
  >
    <CreateDismissNestedDialogHost
      kind="nested-popover"
      id="popover-2"
      modal={modal ? modal[1] : null}
    />
  </CreateDismissNestedDialogHost>
{:else if scenario === 'bubbles-outside' || scenario === 'bubbles-escape'}
  <CreateDismissNestedDialogHost kind="tree-dialog" testId="outer" bubbles={outerBubbles}>
    <CreateDismissNestedDialogHost kind="tree-dialog" testId="inner" bubbles={innerBubbles}>
      <button>test button</button>
    </CreateDismissNestedDialogHost>
  </CreateDismissNestedDialogHost>
{:else if scenario === 'capture-overlay'}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    style="width: 100vw; height: 100vh;"
    onpointerdown={(event) => event.stopPropagation()}
    onkeydown={(event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
      }
    }}
  >
    <span>outside</span>
    <CreateDismissNestedDialogHost kind="portal-dialog" id="outer">
      <CreateDismissNestedDialogHost kind="portal-dialog" id="inner" />
    </CreateDismissNestedDialogHost>
  </div>
{:else if scenario === 'diff-portals'}
  <CreateDismissNestedDialogHost kind="portal-button" triggerText="open 1">
    <CreateDismissNestedDialogHost
      kind="portal-button"
      portalContainer={otherContainer}
      triggerText="open 2"
    >
      <button>nested</button>
    </CreateDismissNestedDialogHost>
  </CreateDismissNestedDialogHost>
  <div bind:this={otherContainer}></div>
{/if}
