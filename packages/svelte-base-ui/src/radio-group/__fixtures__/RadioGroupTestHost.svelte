<script lang="ts">
  import { RadioGroup } from '../index.js';
  import { Radio } from '../../radio/index.js';

  let {
    defaultValue = 'a',
    onValueChange,
    disabled = false,
    readOnly = false,
  }: {
    defaultValue?: string;
    onValueChange?: (val: unknown, details: any) => void;
    disabled?: boolean;
    readOnly?: boolean;
  } = $props();
</script>

<RadioGroup
  name="choice"
  {defaultValue}
  {disabled}
  {readOnly}
  {onValueChange}
  data-testid="rg"
>
  <Radio.Root value="a" data-testid="r-a">A</Radio.Root>
  <Radio.Root value="b" data-testid="r-b">B</Radio.Root>
  <Radio.Root value="c" data-testid="r-c">C</Radio.Root>
</RadioGroup>
