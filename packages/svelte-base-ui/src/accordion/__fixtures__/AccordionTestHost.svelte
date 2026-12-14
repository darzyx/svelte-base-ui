<script lang="ts">
  import { Accordion } from '../index.js';

  export interface AccordionTestHostProps {
    defaultValue?: string[];
    multiple?: boolean;
    disabled?: boolean;
    keepMounted?: boolean;
    onValueChange?: (val: string[], details: any) => void;
  }

  let {
    defaultValue = [],
    multiple = false,
    disabled = false,
    keepMounted = false,
    onValueChange,
  }: AccordionTestHostProps = $props();
</script>

<Accordion.Root {defaultValue} {multiple} {disabled} {keepMounted} {onValueChange}>
  <Accordion.Item value="one" data-testid="item-1">
    <Accordion.Header data-testid="header-1">
      <Accordion.Trigger data-testid="trigger-1">One</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel data-testid="panel-1">Panel One</Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item value="two" data-testid="item-2">
    <Accordion.Header data-testid="header-2">
      <Accordion.Trigger data-testid="trigger-2">Two</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel data-testid="panel-2">Panel Two</Accordion.Panel>
  </Accordion.Item>
</Accordion.Root>
