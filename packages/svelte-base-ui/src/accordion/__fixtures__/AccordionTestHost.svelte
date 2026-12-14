<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Accordion } from '../index.js';

  let {
    defaultValue = [],
    multiple = false,
    disabled = false,
    disableTwo = false,
    orientation = 'vertical',
    direction = 'ltr',
    loopFocus = true,
    keepMounted = false,
    hiddenUntilFound = false,
    onValueChange,
  }: {
    defaultValue?: string[];
    multiple?: boolean;
    disabled?: boolean;
    disableTwo?: boolean;
    orientation?: 'horizontal' | 'vertical';
    direction?: 'ltr' | 'rtl';
    loopFocus?: boolean;
    keepMounted?: boolean;
    hiddenUntilFound?: boolean;
    onValueChange?: (val: string[], details: any) => void;
  } = $props();
</script>

<DirectionProvider {direction}>
  <Accordion.Root
    {defaultValue}
    {multiple}
    {disabled}
    {orientation}
    {loopFocus}
    {keepMounted}
    {hiddenUntilFound}
    {onValueChange}
    data-testid="acc-root"
  >
    <Accordion.Item value="one" data-testid="item-1">
      <Accordion.Header data-testid="header-1">
        <Accordion.Trigger data-testid="trigger-1">One</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel data-testid="panel-1">Panel One</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="two" disabled={disableTwo} data-testid="item-2">
      <Accordion.Header data-testid="header-2">
        <Accordion.Trigger data-testid="trigger-2">Two</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel data-testid="panel-2">Panel Two</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="three" data-testid="item-3">
      <Accordion.Header data-testid="header-3">
        <Accordion.Trigger data-testid="trigger-3">Three</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel data-testid="panel-3">Panel Three</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
</DirectionProvider>
