<script lang="ts">
  import { Dialog } from '../../index.js';
  import { AlertDialog } from '../../../alert-dialog/index.js';

  interface Props {
    scenario:
      | 'keep-mounted'
      | 'touch-initial-focus'
      | 'display-contents-initial-focus'
      | 'display-contents-trap-focus'
      | 'final-focus-explicit'
      | 'final-focus-default'
      | 'nested-count-3-levels'
      | 'nested-count-unmount-open'
      | 'nested-count-unmount-closed'
      | 'nested-count-alert-dialog'
      | 'style-hooks-dialog'
      | 'style-hooks-alert-dialog';
    keepMounted?: boolean | undefined;
  }

  let { scenario, keepMounted }: Props = $props();

  let initialOutsideEl = $state<HTMLInputElement | null>(null);
  let finalOutsideEl = $state<HTMLInputElement | null>(null);
  let showNested = $state(true);
</script>

{#if scenario === 'keep-mounted'}
  <Dialog.Root open={false} modal={false}>
    <Dialog.Portal {keepMounted}>
      <Dialog.Popup />
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'touch-initial-focus'}
  <Dialog.Root modal={false}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="dialog">
        <input data-testid="input" />
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'display-contents-initial-focus'}
  <div>
    <button data-testid="outside-before">Outside before</button>
    <Dialog.Root modal={false}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <form style="display: contents">
          <Dialog.Popup data-testid="dialog-popup">
            <input data-testid="dialog-input" />
            <button type="button">Close</button>
          </Dialog.Popup>
        </form>
      </Dialog.Portal>
    </Dialog.Root>
    <button data-testid="outside-after">Outside after</button>
  </div>
{:else if scenario === 'display-contents-trap-focus'}
  <div>
    <button data-testid="outside-before">Outside before</button>
    <Dialog.Root defaultOpen modal="trap-focus">
      <Dialog.Portal>
        <form style="display: contents">
          <Dialog.Popup data-testid="dialog-popup">
            <input data-testid="first-input" />
            <button type="button" data-testid="second-button">Second</button>
          </Dialog.Popup>
        </form>
      </Dialog.Portal>
    </Dialog.Root>
    <button data-testid="outside-after">Outside after</button>
  </div>
{:else if scenario === 'final-focus-explicit'}
  <div>
    <input data-testid="initial-outside" bind:this={initialOutsideEl} />
    <Dialog.Root>
      <Dialog.Backdrop />
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup
          initialFocus={() => initialOutsideEl}
          finalFocus={() => finalOutsideEl}
        >
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
    <input data-testid="final-outside" bind:this={finalOutsideEl} />
  </div>
{:else if scenario === 'final-focus-default'}
  <div>
    <input data-testid="initial-outside" bind:this={initialOutsideEl} />
    <Dialog.Root>
      <Dialog.Backdrop />
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup initialFocus={() => initialOutsideEl}>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
    <input data-testid="final-outside" bind:this={finalOutsideEl} />
  </div>
{:else if scenario === 'nested-count-3-levels'}
  <Dialog.Root>
    <Dialog.Trigger>Trigger 0</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup0" style={{ position: 'relative' }}>
        <Dialog.Root>
          <Dialog.Trigger>Trigger 1</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Popup data-testid="popup1" style={{ position: 'relative' }}>
              <Dialog.Root>
                <Dialog.Trigger>Trigger 2</Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Popup data-testid="popup2" style={{ position: 'relative' }}>
                    <Dialog.Close>Close 2</Dialog.Close>
                  </Dialog.Popup>
                </Dialog.Portal>
              </Dialog.Root>
              <Dialog.Close>Close 1</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'nested-count-unmount-open'}
  <button type="button" onclick={() => (showNested = !showNested)}>toggle</button>
  <Dialog.Root>
    <Dialog.Trigger>Trigger 0</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup0" style={{ position: 'relative' }}>
        {#if showNested}
          <Dialog.Root>
            <Dialog.Trigger>Trigger 1</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Popup data-testid="popup1" style={{ position: 'relative' }}>
                <Dialog.Close>Close 1</Dialog.Close>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        {/if}
        <Dialog.Close>Close 0</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'nested-count-unmount-closed'}
  <Dialog.Root>
    <Dialog.Trigger>Trigger 0</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup0" style={{ position: 'relative' }}>
        {#if showNested}
          <Dialog.Root>
            <Dialog.Trigger />
            <Dialog.Portal>
              <Dialog.Popup />
            </Dialog.Portal>
          </Dialog.Root>
        {/if}
        <button type="button" onclick={() => (showNested = !showNested)}>toggle</button>
        <Dialog.Close>Close 0</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'nested-count-alert-dialog'}
  <Dialog.Root>
    <Dialog.Trigger>Open Dialog</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="parent-dialog" style={{ position: 'relative' }}>
        <AlertDialog.Root>
          <AlertDialog.Trigger>Open Alert</AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Popup data-testid="nested-alert" style={{ position: 'relative' }}>
              <AlertDialog.Close>Close Alert</AlertDialog.Close>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
        <Dialog.Close>Close Dialog</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'style-hooks-dialog'}
  <Dialog.Root open>
    <Dialog.Portal>
      <Dialog.Popup data-testid="parent-dialog" />
      <Dialog.Root open>
        <Dialog.Portal>
          <Dialog.Popup data-testid="nested-dialog">
            <Dialog.Root>
              <Dialog.Portal>
                <Dialog.Popup />
              </Dialog.Portal>
            </Dialog.Root>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'style-hooks-alert-dialog'}
  <AlertDialog.Root open>
    <AlertDialog.Portal>
      <AlertDialog.Popup data-testid="parent-dialog" />
      <Dialog.Root open>
        <Dialog.Portal>
          <Dialog.Popup data-testid="nested-dialog">
            <Dialog.Root>
              <Dialog.Portal>
                <Dialog.Popup />
              </Dialog.Portal>
            </Dialog.Root>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{/if}
