<script lang="ts">
  import { Button, type ButtonProps } from '../index.js';

  let {
    asSpan = false,
    label = 'Click me',
    ...buttonProps
  }: ButtonProps & { asSpan?: boolean; label?: string } = $props();
</script>

{#snippet spanRender(props: Record<string, any>)}
  <span {...props}>{label}</span>
{/snippet}

{#if asSpan}
  <Button nativeButton={false} render={spanRender} {...buttonProps} />
{:else}
  <Button {...buttonProps}>{label}</Button>
{/if}
