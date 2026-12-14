<script lang="ts" generics="Payload = unknown">
  import DialogRoot from '../../dialog/root/DialogRoot.svelte';
  import type { AlertDialogRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    handle,
    triggerId = $bindable<string | null | undefined>(),
    defaultTriggerId = null,
    children,
  }: AlertDialogRootProps<Payload> = $props();

  let dialogRef: { close: () => void; unmount: () => void } | undefined;

  export function close(): void {
    dialogRef?.close();
  }

  export function unmount(): void {
    dialogRef?.unmount();
  }
</script>

<DialogRoot
  bind:this={dialogRef}
  bind:open
  {defaultOpen}
  {onOpenChange}
  {onOpenChangeComplete}
  modal={true}
  disablePointerDismissal={true}
  role="alertdialog"
  {handle}
  bind:triggerId
  {defaultTriggerId}
  {children}
/>
