<script lang="ts">
  import { untrack } from 'svelte';
  import { Tabs } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';
  import type { TextDirection } from '../../../direction-provider/index.js';
  import { Popover } from '../../../popover/index.js';
  import { Dialog } from '../../../dialog/index.js';
  import type {
    TabsPanelState,
    TabsRootOrientation,
    TabsRootProps,
    TabsTabValue,
  } from '../../types.js';

  export interface TabSpec {
    value: TabsTabValue;
    label?: string;
    id?: string;
    disabled?: boolean;
    testId?: string;
    onPointerDown?: () => void;
    style?: Record<string, string>;
  }

  export interface PanelSpec {
    value: TabsTabValue;
    label?: string;
    keepMounted?: boolean;
    testId?: string;
  }

  let {
    mode = 'basic',
    value,
    hasControlledValue = false,
    defaultValue,
    hasDefaultValue = false,
    orientation,
    direction,
    activateOnFocus,
    onValueChange,
    onKeyDown,
    tabs = [],
    panels = [],
    showFirstTab = true,
    showTab = true,
    showLastTab = true,
    empty = false,
    disableFirst = false,
    enableSecond = false,
    withIndicator = false,
    onPanelRender,
    dynamicInitialTabs = [0, 1],
    dynamicInitialValue = 0,
    dynamicNextTabs = [0, 1, 2],
    dynamicNextValue = 2,
    onAsyncValueChange,
  }: {
    mode?:
      | 'basic'
      | 'null-child'
      | 'empty'
      | 'strict-panels'
      | 'orientation-nested'
      | 'replace-empty-list'
      | 'controlled-remove-last'
      | 'dynamic-add-select'
      | 'nested'
      | 'popover'
      | 'dialog'
      | 'async-controlled'
      | 'toggle-disable-first'
      | 'toggle-enable-second'
      | 'toggle-show-first'
      | 'toggle-show-tab'
      | 'controlled-disable-first';
    value?: TabsTabValue;
    hasControlledValue?: boolean;
    defaultValue?: TabsTabValue;
    hasDefaultValue?: boolean;
    orientation?: TabsRootOrientation;
    direction?: TextDirection;
    activateOnFocus?: boolean;
    onValueChange?: TabsRootProps['onValueChange'];
    onKeyDown?: (event: KeyboardEvent) => void;
    tabs?: TabSpec[];
    panels?: PanelSpec[];
    showFirstTab?: boolean;
    showTab?: boolean;
    showLastTab?: boolean;
    empty?: boolean;
    disableFirst?: boolean;
    enableSecond?: boolean;
    withIndicator?: boolean;
    onPanelRender?: (info: TabsPanelState & { value?: TabsTabValue }) => void;
    dynamicInitialTabs?: TabsTabValue[];
    dynamicInitialValue?: TabsTabValue;
    dynamicNextTabs?: TabsTabValue[];
    dynamicNextValue?: TabsTabValue;
    onAsyncValueChange?: (nextValue: TabsTabValue) => void;
  } = $props();

  let panelState = $state<{ id: string; mounted: boolean; value: string }>({
    id: 'panel-a',
    mounted: true,
    value: 'a',
  });

  let dynTabs = $state<TabsTabValue[]>(untrack(() => [...dynamicInitialTabs]));
  let dynValue = $state<TabsTabValue>(untrack(() => dynamicInitialValue));

  let asyncValue = $state<TabsTabValue>(0);

  function trackPanelRender(val: TabsTabValue, state: TabsPanelState): string {
    onPanelRender?.({ value: val, ...state });
    return '';
  }
</script>

{#if mode === 'null-child'}
  <Tabs.Root bind:value={() => 0, () => {}}>
    {#if false}
      <div></div>
    {/if}
    <Tabs.List>
      <Tabs.Tab value={1} />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'empty'}
  <Tabs.Root bind:value={() => 1, () => {}} />
{:else if mode === 'strict-panels'}
  <button
    type="button"
    onclick={() => (panelState = { id: 'panel-b', mounted: true, value: 'b' })}
  >
    replace
  </button>
  <button
    type="button"
    onclick={() => (panelState = { ...panelState, mounted: false })}
  >
    unmount
  </button>
  <button
    type="button"
    onclick={() => (panelState = { id: 'panel-c', mounted: true, value: 'b' })}
  >
    remount
  </button>
  <Tabs.Root bind:value={() => 'a', () => {}}>
    <Tabs.List>
      <Tabs.Tab value="a">A</Tabs.Tab>
      <Tabs.Tab value="b">B</Tabs.Tab>
    </Tabs.List>
    {#if panelState.mounted}
      {#key panelState.id}
        <Tabs.Panel value={panelState.value} keepMounted />
      {/key}
    {/if}
  </Tabs.Root>
{:else if mode === 'orientation-nested'}
  <Tabs.Root bind:value={() => 0, () => {}} {orientation}>
    <Tabs.List>
      <Tabs.Root />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'toggle-enable-second'}
  <Tabs.Root {onValueChange}>
    <Tabs.List>
      <Tabs.Tab value={0} disabled>Tab 0</Tabs.Tab>
      <Tabs.Tab value={1} disabled={!enableSecond}>Tab 1</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'toggle-disable-first'}
  <Tabs.Root data-testid="root" defaultValue={0} {onValueChange}>
    <Tabs.List>
      <Tabs.Tab value={0} disabled={disableFirst}>Tab 0</Tabs.Tab>
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      {#if tabs.length > 2}
        <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
      {/if}
    </Tabs.List>
    {#each panels as p, i (i)}
      <Tabs.Panel value={p.value} keepMounted={p.keepMounted}>{p.label ?? ''}</Tabs.Panel>
    {/each}
  </Tabs.Root>
{:else if mode === 'controlled-disable-first'}
  <Tabs.Root bind:value={() => 0, () => {}} {onValueChange}>
    <Tabs.List>
      <Tabs.Tab value={0} disabled={disableFirst}>Tab 0</Tabs.Tab>
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'toggle-show-first'}
  <Tabs.Root defaultValue={0} {onValueChange}>
    <Tabs.List>
      {#if showFirstTab}
        <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      {/if}
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'toggle-show-tab'}
  <Tabs.Root defaultValue={0} {onValueChange}>
    <Tabs.List>
      {#if showTab}
        <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      {/if}
    </Tabs.List>
    <Tabs.Panel value={0} keepMounted>Panel 0</Tabs.Panel>
  </Tabs.Root>
{:else if mode === 'replace-empty-list'}
  <Tabs.Root defaultValue={0} {onValueChange}>
    {#key empty ? 'empty' : 'populated'}
      <Tabs.List>
        {#if !empty}
          <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
        {/if}
      </Tabs.List>
    {/key}
    <Tabs.Panel value={0} keepMounted>Panel 0</Tabs.Panel>
  </Tabs.Root>
{:else if mode === 'controlled-remove-last'}
  <button type="button">Before</button>
  <Tabs.Root bind:value={() => 2, () => {}} {onValueChange}>
    <Tabs.List>
      <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      {#if showLastTab}
        <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
      {/if}
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'dynamic-add-select'}
  <div>
    <button
      type="button"
      onclick={() => {
        dynTabs = [...dynamicNextTabs];
        dynValue = dynamicNextValue;
      }}
    >
      Add and Select
    </button>
    <Tabs.Root data-testid="root" bind:value={() => dynValue, () => {}}>
      <Tabs.List>
        {#each dynTabs as tab (tab)}
          <Tabs.Tab value={tab} />
        {/each}
      </Tabs.List>
      {#each dynTabs as tab (tab)}
        <Tabs.Panel value={tab}>
          {#snippet render(props, state)}
            <div {...props}>{trackPanelRender(tab, state)}</div>
          {/snippet}
        </Tabs.Panel>
      {/each}
    </Tabs.Root>
  </div>
{:else if mode === 'nested'}
  <Tabs.Root defaultValue="outer-1">
    <Tabs.List data-testid="outer-list">
      <Tabs.Tab value="outer-1">Outer 1</Tabs.Tab>
      <Tabs.Tab value="outer-2">Outer 2</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="outer-1" data-testid="outer-panel-1">
      <Tabs.Root defaultValue="inner-1">
        <Tabs.List data-testid="inner-list">
          <Tabs.Tab value="inner-1">Inner 1</Tabs.Tab>
          <Tabs.Tab value="inner-2">Inner 2</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="inner-1">Inner panel 1</Tabs.Panel>
        <Tabs.Panel value="inner-2">Inner panel 2</Tabs.Panel>
      </Tabs.Root>
    </Tabs.Panel>
    <Tabs.Panel value="outer-2">Outer panel 2</Tabs.Panel>
  </Tabs.Root>
{:else if mode === 'popover'}
  <Popover.Root>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={8}>
        <Popover.Popup>
          <Tabs.Root defaultValue="overview">
            <Tabs.List>
              <Tabs.Tab value="overview">Overview</Tabs.Tab>
              <Tabs.Tab value="projects">Projects</Tabs.Tab>
              <Tabs.Tab value="account">Account</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="overview" />
            <Tabs.Panel value="projects" />
            <Tabs.Panel value="account" />
          </Tabs.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'dialog'}
  <Dialog.Root>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup>
        <Tabs.Root defaultValue="overview">
          <Tabs.List>
            <Tabs.Tab value="overview">Overview</Tabs.Tab>
            <Tabs.Tab value="projects">Projects</Tabs.Tab>
            <Tabs.Tab value="account">Account</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="overview" />
          <Tabs.Panel value="projects" />
          <Tabs.Panel value="account" />
        </Tabs.Root>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if mode === 'async-controlled'}
  <Tabs.Root
    bind:value={() => asyncValue, () => {}}
    onValueChange={(nextValue) => {
      onAsyncValueChange?.(nextValue);
      Promise.resolve().then(() => {
        asyncValue = nextValue;
      });
    }}
  >
    <Tabs.List {activateOnFocus}>
      <Tabs.Tab value={0}>First</Tabs.Tab>
      <Tabs.Tab value={1} disabled>Disabled</Tabs.Tab>
      <Tabs.Tab value={2}>Third</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else}
  {#snippet body()}
    {#if hasControlledValue}
      <Tabs.Root
        data-testid="root"
        bind:value={() => value, () => {}}
        {orientation}
        {onValueChange}
      >
        <Tabs.List {activateOnFocus} onkeydown={onKeyDown}>
          {#each tabs as tab, idx (idx)}
            <Tabs.Tab
              value={tab.value}
              id={tab.id}
              disabled={tab.disabled}
              data-testid={tab.testId}
              style={tab.style}
              onpointerdown={tab.onPointerDown}
            >
              {tab.label ?? ''}
            </Tabs.Tab>
          {/each}
          {#if withIndicator}
            <Tabs.Indicator data-testid="indicator" />
          {/if}
        </Tabs.List>
        {#each panels as p, idx (idx)}
          {#if onPanelRender}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {#snippet render(props, state)}
                <div {...props}>{p.label ?? ''}{trackPanelRender(p.value, state)}</div>
              {/snippet}
            </Tabs.Panel>
          {:else}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {p.label ?? ''}
            </Tabs.Panel>
          {/if}
        {/each}
      </Tabs.Root>
    {:else if hasDefaultValue}
      <Tabs.Root data-testid="root" {defaultValue} {orientation} {onValueChange}>
        <Tabs.List {activateOnFocus} onkeydown={onKeyDown}>
          {#each tabs as tab, idx (idx)}
            <Tabs.Tab
              value={tab.value}
              id={tab.id}
              disabled={tab.disabled}
              data-testid={tab.testId}
              style={tab.style}
              onpointerdown={tab.onPointerDown}
            >
              {tab.label ?? ''}
            </Tabs.Tab>
          {/each}
          {#if withIndicator}
            <Tabs.Indicator data-testid="indicator" />
          {/if}
        </Tabs.List>
        {#each panels as p, idx (idx)}
          {#if onPanelRender}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {#snippet render(props, state)}
                <div {...props}>{p.label ?? ''}{trackPanelRender(p.value, state)}</div>
              {/snippet}
            </Tabs.Panel>
          {:else}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {p.label ?? ''}
            </Tabs.Panel>
          {/if}
        {/each}
      </Tabs.Root>
    {:else}
      <Tabs.Root data-testid="root" {orientation} {onValueChange}>
        <Tabs.List {activateOnFocus} onkeydown={onKeyDown}>
          {#each tabs as tab, idx (idx)}
            <Tabs.Tab
              value={tab.value}
              id={tab.id}
              disabled={tab.disabled}
              data-testid={tab.testId}
              style={tab.style}
              onpointerdown={tab.onPointerDown}
            >
              {tab.label ?? ''}
            </Tabs.Tab>
          {/each}
          {#if withIndicator}
            <Tabs.Indicator data-testid="indicator" />
          {/if}
        </Tabs.List>
        {#each panels as p, idx (idx)}
          {#if onPanelRender}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {#snippet render(props, state)}
                <div {...props}>{p.label ?? ''}{trackPanelRender(p.value, state)}</div>
              {/snippet}
            </Tabs.Panel>
          {:else}
            <Tabs.Panel value={p.value} keepMounted={p.keepMounted} data-testid={p.testId}>
              {p.label ?? ''}
            </Tabs.Panel>
          {/if}
        {/each}
      </Tabs.Root>
    {/if}
  {/snippet}

  {#if direction}
    <DirectionProvider {direction}>
      {@render body()}
    </DirectionProvider>
  {:else}
    {@render body()}
  {/if}
{/if}
