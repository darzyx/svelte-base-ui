<script lang="ts">
  import { Toolbar } from '../../index.js';
  import { NumberField } from '../../../number-field/index.js';
  import { DirectionProvider, type TextDirection } from '../../../direction-provider/index.js';
  import type { Orientation } from '../../../types/index.js';

  interface Props {
    scenario:
      | 'pointer-disabled'
      | 'checkbox-disabled'
      | 'caret-horizontal'
      | 'orientation-nav'
      | 'disabled-tab'
      | 'disabled-vertical'
      | 'number-field-render'
      | 'number-field-interact'
      | 'number-field-disabled';
    disabled?: boolean;
    direction?: TextDirection;
    orientation?: Orientation;
    onValueChange?: (value: number | null, details: any) => void;
  }

  let {
    scenario,
    disabled = false,
    direction = 'ltr',
    orientation = 'horizontal',
    onValueChange,
  }: Props = $props();
</script>

{#if scenario === 'pointer-disabled'}
  <Toolbar.Root>
    <Toolbar.Button data-testid="button">B</Toolbar.Button>
    <Toolbar.Input data-testid="input" {disabled} />
  </Toolbar.Root>
{:else if scenario === 'checkbox-disabled'}
  <Toolbar.Root>
    <Toolbar.Input type="checkbox" {disabled} />
  </Toolbar.Root>
{:else if scenario === 'caret-horizontal'}
  <DirectionProvider {direction}>
    <Toolbar.Root orientation="horizontal">
      <Toolbar.Button data-testid="before">Before</Toolbar.Button>
      <Toolbar.Input value="abcd" />
      <Toolbar.Button data-testid="after">After</Toolbar.Button>
    </Toolbar.Root>
  </DirectionProvider>
{:else if scenario === 'orientation-nav'}
  <Toolbar.Root {orientation}>
    <Toolbar.Button>B1</Toolbar.Button>
    <Toolbar.Input value="abcd" />
    <Toolbar.Button>B2</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'disabled-tab'}
  <div>
    <Toolbar.Root>
      <Toolbar.Button data-testid="button">B</Toolbar.Button>
      <Toolbar.Input value="abcd" disabled />
    </Toolbar.Root>
    <button type="button" tabindex={0} data-testid="after">after</button>
  </div>
{:else if scenario === 'disabled-vertical'}
  <Toolbar.Root orientation="vertical">
    <Toolbar.Button data-testid="button1">B1</Toolbar.Button>
    <Toolbar.Input value="abcd" disabled />
    <Toolbar.Button data-testid="button2">B2</Toolbar.Button>
  </Toolbar.Root>
{:else if scenario === 'number-field-render'}
  <Toolbar.Root>
    <NumberField.Root>
      <NumberField.Group>
        <Toolbar.Input>
          {#snippet render(props)}
            <NumberField.Input {...props} />
          {/snippet}
        </Toolbar.Input>
      </NumberField.Group>
    </NumberField.Root>
  </Toolbar.Root>
{:else if scenario === 'number-field-interact'}
  <Toolbar.Root>
    <NumberField.Root min={1} max={10} defaultValue={5} {onValueChange}>
      <NumberField.Group>
        <NumberField.Decrement />
        <Toolbar.Input>
          {#snippet render(props)}
            <NumberField.Input {...props} />
          {/snippet}
        </Toolbar.Input>
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  </Toolbar.Root>
{:else if scenario === 'number-field-disabled'}
  <Toolbar.Root>
    <NumberField.Root min={1} max={10} defaultValue={5} {onValueChange}>
      <NumberField.Group>
        <NumberField.Decrement />
        <Toolbar.Input disabled>
          {#snippet render(props)}
            <NumberField.Input {...props} />
          {/snippet}
        </Toolbar.Input>
        <NumberField.Increment />
      </NumberField.Group>
    </NumberField.Root>
  </Toolbar.Root>
{/if}
