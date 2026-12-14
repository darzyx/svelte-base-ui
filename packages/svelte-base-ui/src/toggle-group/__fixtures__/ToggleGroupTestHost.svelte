<script lang="ts">
  import { ToggleGroup } from '../index.js';
  import { Toggle } from '../../toggle/index.js';

  let {
    multiple = false,
    defaultValue = ['left'],
    onValueChange,
  }: {
    multiple?: boolean;
    defaultValue?: string[];
    onValueChange?: (val: readonly string[], details: any) => void;
  } = $props();
</script>

<ToggleGroup {multiple} {defaultValue} {onValueChange} data-testid="tg">
  <Toggle value="left" data-testid="t-left">Left</Toggle>
  <Toggle value="center" data-testid="t-center">Center</Toggle>
  <Toggle value="right" data-testid="t-right">Right</Toggle>
</ToggleGroup>
