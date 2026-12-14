<script lang="ts">
  import { ToggleGroup } from '../index.js';
  import { Toggle } from '../../toggle/index.js';
  import { Toolbar } from '../../toolbar/index.js';
  import { DirectionProvider, type TextDirection } from '../../direction-provider/index.js';
  import type { Orientation } from '../../types/index.js';
  import type { ToggleGroupChangeEventDetails } from '../types.js';

  interface Props {
    scenario:
      | 'basic-two'
      | 'omit-value'
      | 'omit-value-warn'
      | 'disabled-second'
      | 'single-item'
      | 'omit-value-multiple'
      | 'multiple-transitions'
      | 'direction-three'
      | 'basic-three';
    defaultValue?: readonly string[];
    value?: readonly string[];
    disabled?: boolean;
    orientation?: Orientation;
    multiple?: boolean;
    inToolbar?: boolean;
    direction?: TextDirection;
    onValueChange?: (value: readonly string[], details: ToggleGroupChangeEventDetails) => void;
  }

  let {
    scenario,
    defaultValue,
    value,
    disabled,
    orientation,
    multiple,
    inToolbar = false,
    direction = 'ltr',
    onValueChange,
  }: Props = $props();
</script>

{#if scenario === 'basic-two'}
  <ToggleGroup {defaultValue} {value} {disabled} {orientation} {multiple} {onValueChange}>
    <Toggle value="one">One</Toggle>
    <Toggle value="two">Two</Toggle>
  </ToggleGroup>
{:else if scenario === 'omit-value'}
  <ToggleGroup>
    <Toggle />
    <Toggle value="" />
  </ToggleGroup>
{:else if scenario === 'omit-value-warn'}
  <ToggleGroup defaultValue={['one']}>
    <Toggle />
    <Toggle />
  </ToggleGroup>
{:else if scenario === 'disabled-second'}
  <ToggleGroup>
    <Toggle value="one" />
    <Toggle value="two" disabled />
  </ToggleGroup>
{:else if scenario === 'single-item'}
  <ToggleGroup {multiple}>
    <Toggle value="one" />
  </ToggleGroup>
{:else if scenario === 'omit-value-multiple'}
  <ToggleGroup multiple>
    <Toggle value="" />
    <Toggle />
  </ToggleGroup>
{:else if scenario === 'multiple-transitions'}
  {#if inToolbar}
    <Toolbar.Root>
      <Toolbar.Group>
        <ToggleGroup data-testid="toggle-group" defaultValue={['one']} {multiple}>
          <Toggle value="one">One</Toggle>
          <Toggle value="two">Two</Toggle>
        </ToggleGroup>
      </Toolbar.Group>
    </Toolbar.Root>
  {:else}
    <ToggleGroup data-testid="toggle-group" defaultValue={['one']} {multiple}>
      <Toggle value="one">One</Toggle>
      <Toggle value="two">Two</Toggle>
    </ToggleGroup>
  {/if}
{:else if scenario === 'direction-three'}
  <DirectionProvider {direction}>
    <ToggleGroup {orientation}>
      <Toggle value="one">One</Toggle>
      <Toggle value="two">Two</Toggle>
      <Toggle value="three">Three</Toggle>
    </ToggleGroup>
  </DirectionProvider>
{:else if scenario === 'basic-three'}
  <ToggleGroup>
    <Toggle value="one">One</Toggle>
    <Toggle value="two">Two</Toggle>
    <Toggle value="three">Three</Toggle>
  </ToggleGroup>
{/if}
