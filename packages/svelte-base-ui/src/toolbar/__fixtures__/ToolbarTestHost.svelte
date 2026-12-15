<script lang="ts">
  import { Toolbar } from '../index.js';
  import { ToggleGroup } from '../../toggle-group/index.js';
  import { Toggle } from '../../toggle/index.js';

  export interface ToolbarTestHostProps {
    mode?: 'toolbar' | 'toggle-group';
    orientation?: 'horizontal' | 'vertical';
    multiple?: boolean;
    defaultValue?: string[];
    onValueChange?: (val: string[], details: any) => void;
    onPressedChange?: (pressed: boolean, details: any) => void;
  }

  let {
    mode = 'toolbar',
    orientation = 'horizontal',
    multiple = false,
    defaultValue = [],
    onValueChange,
    onPressedChange,
  }: ToolbarTestHostProps = $props();
</script>

{#if mode === 'toolbar'}
  <Toolbar.Root {orientation} data-testid="toolbar">
    <Toolbar.Button data-testid="btn-1">Cut</Toolbar.Button>
    <Toolbar.Button disabled={true} focusableWhenDisabled={false} data-testid="btn-skip">
      Skip
    </Toolbar.Button>
    <Toolbar.Button
      disabled={true}
      focusableWhenDisabled={true}
      data-testid="btn-focusable-disabled"
    >
      Disabled Focusable
    </Toolbar.Button>
    <Toolbar.Separator data-testid="sep" />
    <Toolbar.Group data-testid="group">
      <ToggleGroup {multiple} {defaultValue} {onValueChange}>
        <Toggle value="bold" data-testid="toggle-bold" {onPressedChange}>B</Toggle>
        <Toggle value="italic" data-testid="toggle-italic">I</Toggle>
      </ToggleGroup>
    </Toolbar.Group>
    <Toolbar.Link href="#help" data-testid="link">Help</Toolbar.Link>
    <Toolbar.Input value="" data-testid="input" />
  </Toolbar.Root>
{:else}
  <ToggleGroup {orientation} {multiple} {defaultValue} {onValueChange} data-testid="tg">
    <Toggle value="left" data-testid="t-left" {onPressedChange}>Left</Toggle>
    <Toggle value="center" data-testid="t-center">Center</Toggle>
    <Toggle value="right" data-testid="t-right">Right</Toggle>
  </ToggleGroup>
{/if}
