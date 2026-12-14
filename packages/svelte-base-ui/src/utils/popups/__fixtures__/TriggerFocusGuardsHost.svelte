<script lang="ts">
  import { Dialog } from '../../../dialog/index.js';
  import { Menu } from '../../../menu/index.js';
  import { Popover } from '../../../popover/index.js';
  import type { ReturnFocusProp } from '../../../floating/types.js';

  interface Props {
    scenario:
      | 'exit-transition'
      | 'dynamic-adjacent'
      | 'modal-dialog-trap'
      | 'no-outside-tabbable';
    component: 'Popover' | 'Menu';
    direction: 'forward' | 'backward';
    tabIndex?: number | undefined;
    finalFocusType?: 'ref' | 'function' | undefined;
    change?: 'disabled' | 'tabIndex' | 'hidden' | 'removed' | 'inserted' | 'reordered' | undefined;
  }

  let {
    scenario,
    component,
    direction,
    tabIndex = 0,
    finalFocusType = 'ref',
    change = 'disabled',
  }: Props = $props();

  let open = $state(false);
  let finalFocusEl = $state.raw<HTMLButtonElement | null>(null);

  const resolvedFinalFocus = $derived<ReturnFocusProp | undefined>(
    scenario === 'exit-transition'
      ? finalFocusType === 'ref'
        ? () => finalFocusEl
        : () => true
      : undefined,
  );
</script>

{#snippet testPopup(opts?: {
  controlled?: boolean;
  className?: string;
  finalFocus?: ReturnFocusProp | undefined;
})}
  {#if component === 'Popover'}
    {#if opts?.controlled}
      <Popover.Root modal={false} bind:open>
        <Popover.Trigger tabindex={tabIndex}>Toggle</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup
              class={opts?.className}
              data-testid="popup"
              finalFocus={opts?.finalFocus}
            >
              <button type="button" data-testid="inside">Inside</button>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    {:else}
      <Popover.Root modal={false}>
        <Popover.Trigger tabindex={tabIndex}>Toggle</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup
              class={opts?.className}
              data-testid="popup"
              finalFocus={opts?.finalFocus}
            >
              <button type="button" data-testid="inside">Inside</button>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    {/if}
  {:else if opts?.controlled}
    <Menu.Root modal={false} bind:open>
      <Menu.Trigger tabindex={tabIndex}>Toggle</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup
            class={opts?.className}
            data-testid="popup"
            finalFocus={opts?.finalFocus}
          >
            <Menu.Item data-testid="inside">Inside</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else}
    <Menu.Root modal={false}>
      <Menu.Trigger tabindex={tabIndex}>Toggle</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup
            class={opts?.className}
            data-testid="popup"
            finalFocus={opts?.finalFocus}
          >
            <Menu.Item data-testid="inside">Inside</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {/if}
{/snippet}

{#snippet dynamicControls(reversed: boolean)}
  {#if change === 'inserted'}
    {#if reversed}
      <button type="button">Candidate</button>
      {#if !open}
        <button type="button" data-testid="target">Target</button>
      {/if}
    {:else}
      {#if !open}
        <button type="button" data-testid="target">Target</button>
      {/if}
      <button type="button">Candidate</button>
    {/if}
  {:else if change === 'reordered'}
    {#if (open && !reversed) || (!open && reversed)}
      <button type="button">Candidate</button>
      <button type="button" data-testid="target">Target</button>
    {:else}
      <button type="button" data-testid="target">Target</button>
      <button type="button">Candidate</button>
    {/if}
  {:else if reversed}
    <button type="button" data-testid="target">Target</button>
    {#if !(change === 'removed' && !open)}
      <button
        type="button"
        disabled={change === 'disabled' && !open}
        tabindex={change === 'tabIndex' && !open ? -1 : 0}
        hidden={change === 'hidden' && !open}
      >
        Candidate
      </button>
    {/if}
  {:else}
    {#if !(change === 'removed' && !open)}
      <button
        type="button"
        disabled={change === 'disabled' && !open}
        tabindex={change === 'tabIndex' && !open ? -1 : 0}
        hidden={change === 'hidden' && !open}
      >
        Candidate
      </button>
    {/if}
    <button type="button" data-testid="target">Target</button>
  {/if}
{/snippet}

{#if scenario === 'exit-transition'}
  <div>
    <button type="button" data-testid="before">Before</button>
    {@render testPopup({ className: 'tfg-popup', finalFocus: resolvedFinalFocus })}
    <button type="button" data-testid="after">After</button>
    <button type="button" bind:this={finalFocusEl}>Final focus</button>
  </div>
{:else if scenario === 'dynamic-adjacent'}
  <div>
    {#if direction === 'backward'}
      {@render dynamicControls(true)}
    {/if}
    {@render testPopup({ controlled: true })}
    {#if direction === 'forward'}
      {@render dynamicControls(false)}
    {/if}
  </div>
{:else if scenario === 'modal-dialog-trap'}
  <div>
    <button type="button">Outside dialog</button>
    <Dialog.Root defaultOpen>
      <Dialog.Portal>
        <Dialog.Popup style="position: relative">
          {#if direction === 'forward'}
            <button type="button">Inside dialog</button>
          {/if}
          {@render testPopup()}
          {#if direction === 'backward'}
            <button type="button">Inside dialog</button>
          {/if}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </div>
{:else if scenario === 'no-outside-tabbable'}
  {@render testPopup()}
{/if}
