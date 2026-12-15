<script lang="ts" generics="Payload = unknown">
  import DialogTrigger from '../../dialog/trigger/DialogTrigger.svelte';
  import type { AlertDialogTriggerProps } from '../types.js';

  let {
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: AlertDialogTriggerProps<Payload> = $props();
</script>

<DialogTrigger bind:ref {...restProps} />
