<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import type {
    CompositeGridNavigator,
    DisabledIndices,
    ModifierKey,
  } from '../composite/index.js';
  import CompositeRootInner from './CompositeRootInnerFixture.svelte';

  export interface ItemSpec {
    id: string;
    active?: boolean;
    disabledAttr?: boolean;
    ariaDisabled?: boolean;
    hidden?: boolean;
    group?: boolean;
    hostAfter?: boolean;
  }

  interface Props {
    items: ItemSpec[];
    direction?: 'ltr' | 'rtl';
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
    controlled?: boolean;
    initialHighlightedIndex?: number;
    onHighlightedIndexChange?: (index: number) => void;
  }

  let {
    items,
    direction,
    orientation = 'both',
    grid,
    loopFocus = true,
    onLoop,
    enableHomeAndEndKeys = false,
    modifierKeys = [],
    disabledIndices,
    controlled = false,
    initialHighlightedIndex = 0,
    onHighlightedIndexChange,
  }: Props = $props();

  let highlightedIndex = $state(0);
  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      highlightedIndex = initialHighlightedIndex;
    }
  });
</script>

{#snippet inner()}
  <CompositeRootInner
    {items}
    {orientation}
    {grid}
    {loopFocus}
    {onLoop}
    {enableHomeAndEndKeys}
    {modifierKeys}
    {disabledIndices}
    highlightedIndex={controlled ? highlightedIndex : undefined}
    onHighlightedIndexChange={(idx) => {
      if (controlled) {
        highlightedIndex = idx;
      }
      onHighlightedIndexChange?.(idx);
    }}
  />
{/snippet}

{#if direction}
  <div dir={direction}>
    <DirectionProvider {direction}>
      {@render inner()}
    </DirectionProvider>
  </div>
{:else}
  {@render inner()}
{/if}
