<script lang="ts">
  import { Toolbar } from '../../index.js';
  import { DirectionProvider, type TextDirection } from '../../../direction-provider/index.js';
  import { Portal } from '../../../internals/portal/index.js';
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
      | 'focusable-skip-input'
      | 'focus-mount-effect'
      | 'focus-autofocus'
      | 'focus-late-autofocus'
      | 'portaled-popup';
    direction?: TextDirection;
    orientation?: Orientation;
    showSecond?: boolean;
  }

  let {
    scenario,
    direction = 'ltr',
    orientation = 'horizontal',
    showSecond = false,
  }: Props = $props();

  let secondEl = $state<HTMLElement | null>(null);

  function focusOnMount(node: HTMLElement): void {
    node.focus();
  }

  $effect(() => {
    if (scenario === 'focus-mount-effect') {
      secondEl?.focus();
    }
  });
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
{:else if scenario === 'focus-mount-effect'}
  <button type="button" tabindex={0}>Before</button>
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Toolbar.Button bind:ref={secondEl}>Second</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'focus-autofocus'}
  <button type="button" tabindex={0}>Before</button>
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    <Toolbar.Button>
      {#snippet render(props)}
        <button {@attach focusOnMount} {...props} type="button">Second</button>
      {/snippet}
    </Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'focus-late-autofocus'}
  <button type="button" tabindex={0}>Before</button>
  <Toolbar.Root>
    <Toolbar.Button>First</Toolbar.Button>
    {#if showSecond}
      <Toolbar.Button>
        {#snippet render(props)}
          <button {@attach focusOnMount} {...props} type="button">Second</button>
        {/snippet}
      </Toolbar.Button>
    {/if}
  </Toolbar.Root>
{:else if scenario === 'portaled-popup'}
  <Toolbar.Root>
    <Toolbar.Button data-testid="item-1">First</Toolbar.Button>
    <Toolbar.Button data-testid="item-2">Second</Toolbar.Button>
    <Portal>
      <input data-testid="portaled" value="ab" />
    </Portal>
  </Toolbar.Root>
{/if}
