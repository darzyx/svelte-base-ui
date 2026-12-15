<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Tabs } from '../index.js';

  let {
    defaultValue = 'tab1',
    orientation = 'horizontal',
    direction = 'ltr',
    activateOnFocus = false,
    loopFocus = true,
    renderBeforeHydration = false,
    keepMounted = false,
    onValueChange,
  }: {
    defaultValue?: string | null;
    orientation?: 'horizontal' | 'vertical';
    direction?: 'ltr' | 'rtl';
    activateOnFocus?: boolean;
    loopFocus?: boolean;
    renderBeforeHydration?: boolean;
    keepMounted?: boolean;
    onValueChange?: (val: any, details: any) => void;
  } = $props();
</script>

<DirectionProvider {direction}>
  <Tabs.Root {defaultValue} {orientation} {onValueChange} data-testid="tabs-root">
    <Tabs.List
      {activateOnFocus}
      {loopFocus}
      data-testid="tabs-list"
      style="position: relative; display: flex;"
    >
      <Tabs.Tab value="tab1" data-testid="tab-1" style="width: 80px; height: 32px;">Tab 1</Tabs.Tab>
      <Tabs.Tab value="tab2" data-testid="tab-2" style="width: 100px; height: 32px;">
        Tab 2
      </Tabs.Tab>
      <Tabs.Tab value="tab3" disabled={true} data-testid="tab-3" style="width: 90px; height: 32px;">
        Tab 3
      </Tabs.Tab>
      <Tabs.Indicator {renderBeforeHydration} data-testid="indicator" />
    </Tabs.List>
    <Tabs.Panel value="tab1" {keepMounted} data-testid="panel-1">Panel 1</Tabs.Panel>
    <Tabs.Panel value="tab2" {keepMounted} data-testid="panel-2">Panel 2</Tabs.Panel>
    <Tabs.Panel value="tab3" {keepMounted} data-testid="panel-3">Panel 3</Tabs.Panel>
  </Tabs.Root>
</DirectionProvider>
