<script lang="ts">
  import { untrack } from 'svelte';
  import {
    createCompositeRoot,
    type CompositeGridNavigator,
    type DisabledIndices,
    type ModifierKey,
  } from '../composite/index.js';
  import type { ItemSpec } from './CompositeRootFixture.svelte';
  import CompositeItemFixture from './CompositeItemFixture.svelte';

  interface Props {
    items: ItemSpec[];
    orientation?: 'horizontal' | 'vertical' | 'both';
    grid?: CompositeGridNavigator;
    loopFocus?: boolean;
    onLoop?: (
      event: KeyboardEvent,
      prevIndex: number,
      nextIndex: number,
      elements: ReadonlyArray<HTMLElement>,
    ) => number;
    enableHomeAndEndKeys?: boolean;
    modifierKeys?: readonly ModifierKey[];
    disabledIndices?: DisabledIndices;
    highlightedIndex?: number;
    onHighlightedIndexChange?: (index: number) => void;
  }

  let {
    items,
    orientation = 'both',
    grid,
    loopFocus = true,
    onLoop,
    enableHomeAndEndKeys = false,
    modifierKeys = [],
    disabledIndices,
    highlightedIndex,
    onHighlightedIndexChange,
  }: Props = $props();

  let rootEl = $state.raw<HTMLDivElement | null>(null);

  const root = createCompositeRoot({
    orientation: () => orientation,
    grid: () => grid,
    loopFocus: () => loopFocus,
    onLoop: untrack(() => onLoop)
      ? (e, p, n, els) => onLoop!(e, p, n, els)
      : undefined,
    enableHomeAndEndKeys: () => enableHomeAndEndKeys,
    modifierKeys: () => modifierKeys,
    disabledIndices: () => disabledIndices,
    highlightedIndex: () => highlightedIndex,
    onHighlightedIndexChange: (idx) => onHighlightedIndexChange?.(idx),
    getRootElement: () => rootEl,
  });
</script>

<div bind:this={rootEl} {...(root.props as Record<string, any>)}>
  {#each items as spec (spec.id)}
    {#if spec.group}
      <div role="group">
        <CompositeItemFixture
          testId={spec.id}
          active={spec.active}
          disabledAttr={spec.disabledAttr}
          ariaDisabled={spec.ariaDisabled}
          hidden={spec.hidden}
          text={spec.id}
        />
      </div>
    {:else}
      <CompositeItemFixture
        testId={spec.id}
        active={spec.active}
        disabledAttr={spec.disabledAttr}
        ariaDisabled={spec.ariaDisabled}
        hidden={spec.hidden}
        text={spec.id}
      />
    {/if}
    {#if spec.hostAfter}
      <div data-testid="host"></div>
    {/if}
  {/each}
</div>
