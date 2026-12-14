<script lang="ts">
  import { Toggle } from '../index.js';
  import { ToggleGroup } from '../../toggle-group/index.js';
  import type { ToggleChangeEventDetails } from '../types.js';
  import type { ToggleGroupChangeEventDetails } from '../../toggle-group/types.js';

  interface Props {
    scenario: 'controlled' | 'grouped-cancel' | 'render-composite-props';
    onValueChange?: (value: readonly string[], details: ToggleGroupChangeEventDetails) => void;
    onRenderProps?: (props: Record<PropertyKey, any>) => void;
  }

  let { scenario, onValueChange, onRenderProps }: Props = $props();

  let pressed = $state(false);
</script>

{#if scenario === 'controlled'}
  <div>
    <input
      type="checkbox"
      checked={pressed}
      onchange={() => {
        pressed = !pressed;
      }}
    />
    <Toggle {pressed} />
  </div>
{:else if scenario === 'grouped-cancel'}
  <ToggleGroup {onValueChange}>
    <Toggle
      value="one"
      onPressedChange={(_next: boolean, eventDetails: ToggleChangeEventDetails) => {
        eventDetails.cancel();
      }}
    />
    <Toggle value="two" />
  </ToggleGroup>
{:else if scenario === 'render-composite-props'}
  <ToggleGroup defaultValue={['left']}>
    <Toggle value="left">
      {#snippet render(props)}
        <button type="button" {...props}>{onRenderProps?.(props) ?? ''}Left</button>
      {/snippet}
    </Toggle>
  </ToggleGroup>
{/if}
