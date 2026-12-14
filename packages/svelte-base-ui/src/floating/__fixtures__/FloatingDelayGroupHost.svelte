<script lang="ts">
  import { FloatingDelayGroup } from '../index.js';
  import DelayGroupTooltipItem from './DelayGroupTooltipItem.svelte';

  interface Props {
    delay: number | { open?: number; close?: number };
    timeoutMs?: number;
    mode?: 'default' | 'remove-inactive' | 'remove-closed';
  }

  let { delay, timeoutMs, mode = 'default' }: Props = $props();

  let showFirst = $state(true);
  let showSecond = $state(true);
</script>

<FloatingDelayGroup {delay} {timeoutMs}>
  {#if showFirst}
    <DelayGroupTooltipItem label="one" />
  {/if}
  {#if showSecond}
    <DelayGroupTooltipItem label="two" />
  {/if}
  {#if mode !== 'remove-closed'}
    <DelayGroupTooltipItem label="three" />
  {/if}
  {#if mode === 'remove-inactive'}
    <button type="button" onclick={() => (showSecond = false)}>Remove inactive</button>
  {/if}
  {#if mode === 'remove-closed'}
    <button type="button" onclick={() => (showFirst = false)}>Remove closed</button>
  {/if}
</FloatingDelayGroup>
