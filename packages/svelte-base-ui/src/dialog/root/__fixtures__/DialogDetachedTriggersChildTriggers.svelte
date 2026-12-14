<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    handle: ReturnType<typeof Dialog.createHandle<() => number>>;
  }

  let { handle }: Props = $props();
  let payloads = $state([1, 2]);
</script>

<div>
  <Dialog.Trigger id="trigger-1" payload={() => payloads[0]!} {handle}>Dialog 1</Dialog.Trigger>
  <Dialog.Trigger id="trigger-2" payload={() => payloads[1]!} {handle}>Dialog 2</Dialog.Trigger>
  <button type="button" onclick={() => (payloads = [8, 16])}>Update payloads</button>
</div>
