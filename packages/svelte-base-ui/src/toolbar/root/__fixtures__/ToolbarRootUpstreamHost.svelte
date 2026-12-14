<script lang="ts">
  import { Toolbar } from '../../index.js';
  import { DirectionProvider, type TextDirection } from '../../../direction-provider/index.js';
  import type { Orientation } from '../../../types/index.js';
  import OptionalToolbarConsumer from './OptionalToolbarConsumer.svelte';

  interface Props {
    scenario:
      | 'context'
      | 'keyboard-nav'
      | 'no-loop'
      | 'disabled-all'
      | 'focusable-default'
      | 'focusable-individual'
      | 'focusable-first-disabled'
      | 'focusable-enabled-false'
      | 'focusable-skip-input';
    direction?: TextDirection;
    orientation?: Orientation;
  }

  let { scenario, direction = 'ltr', orientation = 'horizontal' }: Props = $props();
</script>

{#if scenario === 'context'}
  <div>
    <OptionalToolbarConsumer />
    <Toolbar.Root orientation="vertical">
      <OptionalToolbarConsumer />
    </Toolbar.Root>
  </div>
{:else if scenario === 'keyboard-nav'}
  <DirectionProvider {direction}>
    <Toolbar.Root dir={direction} {orientation}>
      <Toolbar.Button>B1</Toolbar.Button>
      <Toolbar.Link href="https://base-ui.com">Link</Toolbar.Link>
      <Toolbar.Group>
        <Toolbar.Button>G1</Toolbar.Button>
        <Toolbar.Button>G2</Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Input value="" />
    </Toolbar.Root>
  </DirectionProvider>
{:else if scenario === 'no-loop'}
  <Toolbar.Root loopFocus={false}>
    <Toolbar.Button data-testid="first">First</Toolbar.Button>
    <Toolbar.Button data-testid="last">Last</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'disabled-all'}
  <Toolbar.Root disabled>
    <Toolbar.Button />
    <Toolbar.Link href="https://base-ui.com">Link</Toolbar.Link>
    <Toolbar.Input value="" />
    <Toolbar.Group>
      <Toolbar.Button />
      <Toolbar.Link href="https://base-ui.com">Link</Toolbar.Link>
      <Toolbar.Input value="" />
    </Toolbar.Group>
  </Toolbar.Root>
{:else if scenario === 'focusable-default'}
  <Toolbar.Root>
    <Toolbar.Button disabled>B1</Toolbar.Button>
    <Toolbar.Group>
      <Toolbar.Button disabled>G1</Toolbar.Button>
      <Toolbar.Button disabled>G2</Toolbar.Button>
    </Toolbar.Group>
    <Toolbar.Input value="" disabled />
  </Toolbar.Root>
{:else if scenario === 'focusable-individual'}
  <Toolbar.Root>
    <Toolbar.Button disabled>B1</Toolbar.Button>
    <Toolbar.Group>
      <Toolbar.Button disabled>G1</Toolbar.Button>
      <Toolbar.Button disabled focusableWhenDisabled={false}>G2</Toolbar.Button>
    </Toolbar.Group>
    <Toolbar.Input value="" disabled />
  </Toolbar.Root>
{:else if scenario === 'focusable-first-disabled'}
  <Toolbar.Root>
    <Toolbar.Button disabled focusableWhenDisabled={false}>B1</Toolbar.Button>
    <Toolbar.Button>B2</Toolbar.Button>
    <Toolbar.Button>B3</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'focusable-enabled-false'}
  <Toolbar.Root>
    <Toolbar.Button>B1</Toolbar.Button>
    <Toolbar.Button focusableWhenDisabled={false}>B2</Toolbar.Button>
    <Toolbar.Button>B3</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'focusable-skip-input'}
  <Toolbar.Root>
    <Toolbar.Button>B1</Toolbar.Button>
    <Toolbar.Input value="" disabled focusableWhenDisabled={false} />
    <Toolbar.Button>B2</Toolbar.Button>
  </Toolbar.Root>
{/if}
