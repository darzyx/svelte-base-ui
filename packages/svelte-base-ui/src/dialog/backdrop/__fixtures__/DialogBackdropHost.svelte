<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario:
      | 'role'
      | 'nested-default'
      | 'non-nested'
      | 'multi-level-default'
      | 'multi-level-force';
  }

  let { scenario }: Props = $props();
  let nestedOpen = $state(true);
  let level2Open = $state(true);
  let level3Open = $state(true);
</script>

{#if scenario === 'role'}
  <Dialog.Root open>
    <Dialog.Backdrop data-testid="backdrop" />
  </Dialog.Root>
{:else if scenario === 'nested-default'}
  <Dialog.Root open>
    <Dialog.Backdrop data-testid="root-backdrop" />
    <Dialog.Portal>
      <Dialog.Popup>
        Root dialog
        <Dialog.Root bind:open={nestedOpen}>
          <Dialog.Backdrop data-testid="nested-backdrop" />
          <Dialog.Portal>
            <Dialog.Popup>Nested dialog</Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'non-nested'}
  <Dialog.Root open>
    <Dialog.Backdrop data-testid="backdrop" />
    <Dialog.Portal>
      <Dialog.Popup>Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'multi-level-default'}
  <Dialog.Root open>
    <Dialog.Backdrop data-testid="level-1-backdrop" />
    <Dialog.Portal>
      <Dialog.Popup>
        Level 1 dialog
        <Dialog.Root bind:open={level2Open}>
          <Dialog.Backdrop data-testid="level-2-backdrop" />
          <Dialog.Portal>
            <Dialog.Popup>
              Level 2 dialog
              <Dialog.Root bind:open={level3Open}>
                <Dialog.Backdrop data-testid="level-3-backdrop" />
                <Dialog.Portal>
                  <Dialog.Popup>Level 3 dialog</Dialog.Popup>
                </Dialog.Portal>
              </Dialog.Root>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'multi-level-force'}
  <Dialog.Root open>
    <Dialog.Backdrop data-testid="level-1-backdrop" forceRender />
    <Dialog.Portal>
      <Dialog.Popup>
        Level 1 dialog
        <Dialog.Root bind:open={level2Open}>
          <Dialog.Backdrop data-testid="level-2-backdrop" forceRender />
          <Dialog.Portal>
            <Dialog.Popup>
              Level 2 dialog
              <Dialog.Root bind:open={level3Open}>
                <Dialog.Backdrop data-testid="level-3-backdrop" forceRender />
                <Dialog.Portal>
                  <Dialog.Popup>Level 3 dialog</Dialog.Popup>
                </Dialog.Portal>
              </Dialog.Root>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
