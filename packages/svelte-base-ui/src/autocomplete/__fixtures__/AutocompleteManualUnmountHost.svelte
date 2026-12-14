<script lang="ts">
  import { untrack } from 'svelte';
  import { Autocomplete, type AutocompleteRootChangeEventDetails } from '../index.js';

  let {
    open: openProp,
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    onOpenChangeComplete: onOpenChangeCompleteProp,
    deferredClose = false,
    reopenOnFirstComplete = false,
    preventUnmountOnClose = false,
    onActions,
  }: {
    open?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    onOpenChange?:
      | ((open: boolean, details: AutocompleteRootChangeEventDetails) => void)
      | undefined;
    onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    deferredClose?: boolean | undefined;
    reopenOnFirstComplete?: boolean | undefined;
    preventUnmountOnClose?: boolean | undefined;
    onActions?: ((actions: { close: () => void; unmount: () => void }) => void) | undefined;
  } = $props();

  let internalOpen = $state(untrack(() => openProp ?? defaultOpen));
  let didReopen = false;

  $effect.pre(() => {
    if (openProp !== undefined) {
      internalOpen = openProp;
    }
  });

  let rootRef: { close: () => void; unmount: () => void } | undefined;

  $effect(() => {
    if (rootRef) {
      onActions?.(rootRef);
    }
  });

  export function close(): void {
    rootRef?.close();
  }

  export function unmount(): void {
    rootRef?.unmount();
  }

  function handleOpenChange(nextOpen: boolean, details: AutocompleteRootChangeEventDetails): void {
    onOpenChangeProp?.(nextOpen, details);
    if (!nextOpen && preventUnmountOnClose && !details.isCanceled) {
      details.preventUnmountOnClose();
    }
    if (!details.isCanceled) {
      if (deferredClose) {
        Promise.resolve().then(() => {
          internalOpen = nextOpen;
        });
      } else {
        internalOpen = nextOpen;
      }
    }
  }

  function handleOpenChangeComplete(nextOpen: boolean): void {
    onOpenChangeCompleteProp?.(nextOpen);
    if (reopenOnFirstComplete && !nextOpen && !didReopen) {
      didReopen = true;
      internalOpen = true;
    }
  }
</script>

<Autocomplete.Root
  bind:this={rootRef}
  openOnInputClick
  open={openProp !== undefined ? openProp : internalOpen}
  onOpenChange={handleOpenChange}
  onOpenChangeComplete={handleOpenChangeComplete}
>
  <Autocomplete.Input />
  <Autocomplete.Portal>
    <Autocomplete.Positioner>
      <Autocomplete.Popup>
        <Autocomplete.List>
          <Autocomplete.Item value="apple">Apple</Autocomplete.Item>
        </Autocomplete.List>
      </Autocomplete.Popup>
    </Autocomplete.Positioner>
  </Autocomplete.Portal>
</Autocomplete.Root>
