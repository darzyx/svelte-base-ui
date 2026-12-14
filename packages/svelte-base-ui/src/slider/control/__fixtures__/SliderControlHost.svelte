<script lang="ts">
  import { Slider, type SliderRootProps } from '../../index.js';
  import type { Orientation } from '../../../types/index.js';

  export type SliderControlScenario =
    | 'default'
    | 'stacked-max'
    | 'swap-unrendered-thumb'
    | 'min-distance-none'
    | 'inset'
    | 'single-array'
    | 'release-capture'
    | 'dropped-ref'
    | 'text-node'
    | 'no-thumbs-inset'
    | 'cancelled'
    | 'shrink-mid-drag'
    | 'grow-mid-drag';

  export interface SliderControlHostProps {
    scenario: SliderControlScenario;
    disabled?: boolean;
    orientation?: Orientation;
    onValueChange?: SliderRootProps['onValueChange'];
    onValueCommitted?: SliderRootProps['onValueCommitted'];
  }

  let {
    scenario,
    disabled = false,
    orientation = 'horizontal',
    onValueChange,
    onValueCommitted,
  }: SliderControlHostProps = $props();

  let shrinkValue = $state<number[]>([10, 20, 30]);
  let growValue = $state<number[]>([10, 20]);
</script>

{#if scenario === 'default'}
  <Slider.Root defaultValue={50}>
    <Slider.Control data-testid="control">
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'stacked-max'}
  <Slider.Root defaultValue={[100, 100, 100]} {onValueChange}>
    <Slider.Control data-testid="control">
      <Slider.Thumb index={0} data-testid="thumb-0" />
      <Slider.Thumb index={1} data-testid="thumb-1" />
      <Slider.Thumb index={2} data-testid="thumb-2" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'swap-unrendered-thumb'}
  <Slider.Root defaultValue={[20, 40]} thumbCollisionBehavior="swap" {onValueChange}>
    <Slider.Control data-testid="control">
      <Slider.Thumb index={0} data-testid="thumb" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'min-distance-none'}
  <Slider.Root
    value={[20, 40]}
    thumbCollisionBehavior="none"
    minStepsBetweenValues={50}
    {onValueChange}
  >
    <Slider.Control data-testid="control">
      <Slider.Thumb index={0} data-testid="thumb" />
      <Slider.Thumb index={1} />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'inset'}
  <Slider.Root
    defaultValue={50}
    {orientation}
    thumbAlignment="edge-client-only"
    {onValueChange}
  >
    <Slider.Control data-testid="control">
      <Slider.Thumb data-testid="thumb" />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'single-array'}
  <Slider.Root defaultValue={[25]} {onValueChange} {onValueCommitted}>
    <Slider.Control data-testid="control">
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'release-capture'}
  <Slider.Root defaultValue={20}>
    <Slider.Control data-testid="control">
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'dropped-ref'}
  <Slider.Root defaultValue={20} {onValueChange}>
    <Slider.Control data-testid="control">
      {#snippet render(props)}
        <!-- Deliberately drops Symbol attachments (control ref) while keeping event handler -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div data-testid="control" onpointerdown={props.onpointerdown}>
          <Slider.Thumb />
        </div>
      {/snippet}
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'text-node'}
  <Slider.Root defaultValue={20} {onValueChange}>
    <Slider.Control data-testid="control">
      <span data-testid="track-text">Track</span>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'no-thumbs-inset'}
  <Slider.Root defaultValue={20} thumbAlignment="edge-client-only" {onValueChange}>
    <Slider.Control data-testid="control" />
  </Slider.Root>
{:else if scenario === 'cancelled'}
  <Slider.Root {disabled} defaultValue={20} {onValueChange} {onValueCommitted}>
    <Slider.Control data-testid="control">
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
  <div data-testid="elsewhere"></div>
{:else if scenario === 'shrink-mid-drag'}
  <button type="button" onclick={() => (shrinkValue = [10, 20])}>shrink</button>
  <Slider.Root
    value={shrinkValue}
    min={0}
    max={100}
    {onValueChange}
    {onValueCommitted}
  >
    <Slider.Control data-testid="control">
      {#each shrinkValue as _, index (index)}
        <Slider.Thumb {index} data-testid={`thumb-${index}`} />
      {/each}
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'grow-mid-drag'}
  <button type="button" onclick={() => (growValue = [10, 20, 30])}>grow</button>
  <Slider.Root
    value={growValue}
    min={0}
    max={100}
    onValueChange={(nextValue, details) => {
      onValueChange?.(nextValue, details);
      growValue = nextValue as number[];
    }}
    {onValueCommitted}
  >
    <Slider.Control data-testid="control">
      {#each growValue as _, index (index)}
        <Slider.Thumb {index} data-testid={`thumb-${index}`} />
      {/each}
    </Slider.Control>
  </Slider.Root>
{/if}
