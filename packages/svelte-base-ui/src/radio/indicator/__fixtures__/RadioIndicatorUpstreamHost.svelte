<script lang="ts">
  import { untrack } from 'svelte';
  import { Radio } from '../../index.js';
  import { RadioGroup } from '../../../radio-group/index.js';

  export type RadioIndicatorScenario =
    | 'remove-no-animation'
    | 'remove-on-animation-finish'
    | 'enter-starting-style'
    | 'ending-style-before-unmount';

  export interface RadioIndicatorUpstreamHostProps {
    scenario: RadioIndicatorScenario;
    onAnimationEnd?: () => void;
    onTransitionEnd?: () => void;
  }

  let { scenario, onAnimationEnd, onTransitionEnd }: RadioIndicatorUpstreamHostProps = $props();

  let value = $state(untrack(() => (scenario === 'enter-starting-style' ? 'b' : 'a')));
</script>

{#if scenario === 'remove-no-animation'}
  <div>
    <button type="button" onclick={() => (value = 'b')}>Close</button>
    <RadioGroup {value}>
      <Radio.Root value="a">
        <Radio.Indicator class="animation-test-indicator" data-testid="indicator-a" />
      </Radio.Root>
      <Radio.Root value="a">
        <Radio.Indicator class="animation-test-indicator" />
      </Radio.Root>
    </RadioGroup>
  </div>
{:else if scenario === 'remove-on-animation-finish'}
  <div>
    <button type="button" onclick={() => (value = 'b')}>Close</button>
    <RadioGroup {value}>
      <Radio.Root value="a">
        <Radio.Indicator
          class="animation-test-indicator"
          keepMounted
          onanimationend={onAnimationEnd}
          data-testid="indicator-a"
        />
      </Radio.Root>
      <Radio.Root value="a">
        <Radio.Indicator class="animation-test-indicator" keepMounted />
      </Radio.Root>
    </RadioGroup>
  </div>
{:else if scenario === 'enter-starting-style'}
  <div>
    <button type="button" onclick={() => (value = 'a')}>Select a</button>
    <RadioGroup {value}>
      <Radio.Root value="a">
        <Radio.Indicator
          class="animation-test-indicator"
          data-testid="indicator-a"
          ontransitionend={onTransitionEnd}
        />
      </Radio.Root>
      <Radio.Root value="b">
        <Radio.Indicator class="animation-test-indicator" data-testid="indicator-b" />
      </Radio.Root>
    </RadioGroup>
  </div>
{:else if scenario === 'ending-style-before-unmount'}
  <div>
    <button type="button" onclick={() => (value = 'b')}>Select b</button>
    <RadioGroup {value}>
      <Radio.Root value="a">
        <Radio.Indicator class="animation-test-indicator" data-testid="indicator-a" />
      </Radio.Root>
      <Radio.Root value="b">
        <Radio.Indicator class="animation-test-indicator" data-testid="indicator-b" />
      </Radio.Root>
    </RadioGroup>
  </div>
{/if}
