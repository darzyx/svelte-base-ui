<script lang="ts">
  import { Drawer, type DrawerSwipeDirection } from '../../index.js';

  interface Props {
    scenario: 'cross-axis-flick' | 'axis-flick-velocity' | 'horizontal-scroll-edges';
    axis?: 'x' | 'y';
    dir?: 'ltr' | 'rtl';
    swipeDirection?: DrawerSwipeDirection;
    containerWidth?: number;
    contentWidth?: number;
    reverse?: boolean;
    zoom?: number;
  }

  let {
    scenario,
    axis = 'x',
    dir = 'ltr',
    swipeDirection = 'down',
    containerWidth = 200,
    contentWidth = 1000,
    reverse = false,
    zoom,
  }: Props = $props();
</script>

{#if scenario === 'cross-axis-flick'}
  <Drawer.Root>
    <div data-testid="scroll" style="width: 200px; overflow-x: auto">
      <div style="width: 1000px">
        <Drawer.SwipeArea data-testid="swipe-area" style={{ height: '200px' }} />
      </div>
    </div>
  </Drawer.Root>
{:else if scenario === 'axis-flick-velocity'}
  <Drawer.Root>
    <div
      data-testid="scroll"
      style={axis === 'x' ? 'width: 200px; overflow-x: auto' : 'height: 200px; overflow-y: auto'}
    >
      <div style={axis === 'x' ? 'width: 1000px' : 'height: 1000px'}>
        <Drawer.SwipeArea
          data-testid="swipe-area"
          style={{ height: axis === 'x' ? '200px' : '1000px' }}
        />
      </div>
    </div>
  </Drawer.Root>
{:else if scenario === 'horizontal-scroll-edges'}
  <Drawer.Root {swipeDirection}>
    <div
      data-testid="scroll"
      {dir}
      style:width={`${containerWidth}px`}
      style:overflow-x="auto"
      style:display={reverse ? 'flex' : 'block'}
      style:flex-direction="row-reverse"
      style:zoom={zoom}
    >
      <div style:width={`${contentWidth}px`} style:flex-shrink="0">
        <Drawer.SwipeArea data-testid="swipe-area" style={{ height: '200px' }} />
      </div>
    </div>
  </Drawer.Root>
{/if}
