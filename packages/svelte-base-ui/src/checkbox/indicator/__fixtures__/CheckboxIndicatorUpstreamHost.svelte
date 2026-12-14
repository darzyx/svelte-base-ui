<script lang="ts">
  import { untrack } from 'svelte';
  import { Checkbox } from '../../index.js';

  export type CheckboxIndicatorScenario =
    | 'default'
    | 'checked'
    | 'keep-mounted-unchecked'
    | 'keep-mounted-checked'
    | 'keep-mounted-indeterminate'
    | 'remove-no-animation'
    | 'remove-on-animation-finish'
    | 'enter-starting-style'
    | 'ending-style-before-unmount'
    | 'batch-remove-multiple';

  export interface CheckboxIndicatorUpstreamHostProps {
    scenario: CheckboxIndicatorScenario;
    onAnimationEnd?: () => void;
    onTransitionEnd?: () => void;
    onIndicatorRef?: (el: HTMLSpanElement | null) => void;
  }

  let {
    scenario,
    onAnimationEnd,
    onTransitionEnd,
    onIndicatorRef,
  }: CheckboxIndicatorUpstreamHostProps = $props();

  let checked = $state(
    untrack(() => (scenario === 'enter-starting-style' ? false : true)),
  );
  let indicatorRef = $state<HTMLSpanElement | null | undefined>(null);

  $effect(() => {
    onIndicatorRef?.(indicatorRef ?? null);
  });
</script>

{#if scenario === 'default'}
  <Checkbox.Root>
    <Checkbox.Indicator data-testid="indicator" />
  </Checkbox.Root>
{:else if scenario === 'checked'}
  <Checkbox.Root checked>
    <Checkbox.Indicator data-testid="indicator" />
  </Checkbox.Root>
{:else if scenario === 'keep-mounted-unchecked'}
  <Checkbox.Root>
    <Checkbox.Indicator data-testid="indicator" keepMounted />
  </Checkbox.Root>
{:else if scenario === 'keep-mounted-checked'}
  <Checkbox.Root checked>
    <Checkbox.Indicator data-testid="indicator" keepMounted />
  </Checkbox.Root>
{:else if scenario === 'keep-mounted-indeterminate'}
  <Checkbox.Root indeterminate>
    <Checkbox.Indicator data-testid="indicator" keepMounted />
  </Checkbox.Root>
{:else if scenario === 'remove-no-animation'}
  <div>
    <button type="button" onclick={() => (checked = false)}>Close</button>
    <Checkbox.Root {checked}>
      <Checkbox.Indicator data-testid="indicator" />
    </Checkbox.Root>
  </div>
{:else if scenario === 'remove-on-animation-finish'}
  <div>
    <button type="button" onclick={() => (checked = false)}>Close</button>
    <Checkbox.Root {checked}>
      <Checkbox.Indicator
        class="animation-test-indicator"
        data-testid="indicator"
        onanimationend={onAnimationEnd}
        keepMounted
      />
    </Checkbox.Root>
  </div>
{:else if scenario === 'enter-starting-style'}
  <div>
    <button type="button" onclick={() => (checked = true)}>Check</button>
    <Checkbox.Root {checked}>
      <Checkbox.Indicator
        class="animation-test-indicator"
        data-testid="indicator"
        ontransitionend={onTransitionEnd}
        bind:ref={indicatorRef}
      />
    </Checkbox.Root>
  </div>
{:else if scenario === 'ending-style-before-unmount'}
  <div>
    <button type="button" onclick={() => (checked = false)}>Uncheck</button>
    <Checkbox.Root {checked}>
      <Checkbox.Indicator class="animation-test-indicator" data-testid="indicator" />
    </Checkbox.Root>
  </div>
{:else if scenario === 'batch-remove-multiple'}
  <div>
    <button type="button" onclick={() => (checked = false)}>Uncheck</button>
    {#each Array.from({ length: 10 }, (_, index) => index) as index (index)}
      <Checkbox.Root {checked}>
        <Checkbox.Indicator class="animation-test-indicator" data-testid={`indicator-${index}`} />
      </Checkbox.Root>
    {/each}
  </div>
{/if}
