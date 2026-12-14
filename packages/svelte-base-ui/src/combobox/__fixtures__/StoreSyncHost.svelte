<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Autocomplete } from '../../autocomplete/index.js';
  import type { ComboboxStore } from '../store/ComboboxStore.svelte.js';
  import StoreProbe from './StoreProbe.svelte';

  let {
    mode = 'inline-ownership',
    inline = false,
    withPopupInput = true,
    onStore,
    onSnapshot,
    onOpenChange,
    onDispatched,
  }: {
    mode?: 'inline-ownership' | 'earliest-command' | 'hydrate-ownership';
    inline?: boolean;
    withPopupInput?: boolean;
    onStore?: (store: ComboboxStore) => void;
    onSnapshot?: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    onDispatched?: () => void;
  } = $props();

  let dispatched = false;
  const triggerAttach: Attachment<HTMLElement> = (element) => {
    if (!dispatched) {
      dispatched = true;
      untrack(() => onDispatched?.());
      element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    }
  };
</script>

{#if mode === 'inline-ownership'}
  <Autocomplete.Root items={['alpha', 'beta']} {inline} name="search">
    <StoreProbe {onStore} {onSnapshot} />
    <Autocomplete.Trigger data-testid="trigger" />
    <Autocomplete.Portal keepMounted>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          {#if withPopupInput}
            <Autocomplete.Input data-testid="popup-input" />
          {/if}
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if mode === 'earliest-command'}
  <Autocomplete.Root items={['alpha', 'beta']} {onOpenChange}>
    <Autocomplete.Trigger data-testid="trigger" {@attach triggerAttach} />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup>
          <Autocomplete.Input />
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{:else if mode === 'hydrate-ownership'}
  <Autocomplete.Root items={['alpha', 'beta']} name="search">
    <Autocomplete.Input data-testid="input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner />
    </Autocomplete.Portal>
  </Autocomplete.Root>
{/if}
