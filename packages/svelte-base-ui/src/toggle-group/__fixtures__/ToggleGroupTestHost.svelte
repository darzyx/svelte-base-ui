<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { ToggleGroup } from '../index.js';
  import { Toggle } from '../../toggle/index.js';

  let {
    multiple = false,
    defaultValue = ['left'],
    orientation = 'horizontal',
    loopFocus = true,
    disabled = false,
    disableCenter = false,
    direction = 'ltr',
    onValueChange,
  }: {
    multiple?: boolean;
    defaultValue?: string[];
    orientation?: 'horizontal' | 'vertical';
    loopFocus?: boolean;
    disabled?: boolean;
    disableCenter?: boolean;
    direction?: 'ltr' | 'rtl';
    onValueChange?: (val: readonly string[], details: any) => void;
  } = $props();
</script>

<DirectionProvider {direction}>
  <ToggleGroup
    {multiple}
    {defaultValue}
    {orientation}
    {loopFocus}
    {disabled}
    {onValueChange}
    data-testid="tg"
  >
    <Toggle value="left" data-testid="t-left">Left</Toggle>
    <Toggle value="center" disabled={disableCenter} data-testid="t-center">Center</Toggle>
    <Toggle value="right" data-testid="t-right">Right</Toggle>
  </ToggleGroup>
</DirectionProvider>
