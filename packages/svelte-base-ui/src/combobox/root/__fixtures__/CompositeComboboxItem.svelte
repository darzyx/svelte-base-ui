<script lang="ts">
  import { createCompositeItem } from '../../../internals/composite/index.js';
  import { mergeProps } from '../../../merge-props/index.js';

  interface Props {
    tag: 'button' | 'input';
    label?: string;
    externalProps?: Record<string, any>;
  }

  let { tag, label, externalProps }: Props = $props();
  const item = createCompositeItem();
  const merged: Record<string, any> = $derived(
    externalProps ? mergeProps(item.getProps(), externalProps) : item.getProps(),
  );
</script>

{#if tag === 'button'}
  <button type="button" {...merged}>{label}</button>
{:else}
  <input {...merged} />
{/if}
