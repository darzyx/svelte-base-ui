<script lang="ts">
  import { Tabs } from '../../index.js';
  import type { TabsRootProps, TabsTabState, TabsTabValue } from '../../types.js';

  let {
    mode = 'two-tabs',
    value = 0,
    onValueChange,
    disabledSecond = false,
    activateOnFocus = false,
    onTabRender,
  }: {
    mode?:
      | 'anchor'
      | 'outside-list'
      | 'two-tabs'
      | 'render-state'
      | 'render-custom-id'
      | 'render-undefined-id';
    value?: TabsTabValue;
    onValueChange?: TabsRootProps['onValueChange'];
    disabledSecond?: boolean;
    activateOnFocus?: boolean;
    onTabRender?: (info: TabsTabState & { value: TabsTabValue }) => void;
  } = $props();

  function trackRender(tabValue: TabsTabValue, state: TabsTabState): string {
    onTabRender?.({ value: tabValue, ...state });
    return '';
  }
</script>

{#if mode === 'anchor'}
  <Tabs.Root defaultValue="overview">
    <Tabs.List>
      <Tabs.Tab nativeButton={false} value="overview">
        {#snippet render(props)}
          <a href="#overview" {...props}>Overview</a>
        {/snippet}
      </Tabs.Tab>
      <Tabs.Tab nativeButton={false} value="details">
        {#snippet render(props)}
          <a href="#details" {...props}>Details</a>
        {/snippet}
      </Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'outside-list'}
  <Tabs.Root>
    <Tabs.Tab value="1" />
  </Tabs.Root>
{:else if mode === 'render-state'}
  <Tabs.Root bind:value={() => value, () => {}}>
    <Tabs.List>
      <Tabs.Tab value={0}>
        {#snippet render(props, state)}
          <button {...props}>Tab 0{trackRender(0, state)}</button>
        {/snippet}
      </Tabs.Tab>
      <Tabs.Tab value={1}>
        {#snippet render(props, state)}
          <button {...props}>Tab 1{trackRender(1, state)}</button>
        {/snippet}
      </Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'render-custom-id'}
  <Tabs.Root defaultValue="one">
    <Tabs.List>
      <Tabs.Tab value="one">
        {#snippet render(props)}
          <button {...props} id="custom">Tab</button>
        {/snippet}
      </Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="one">Panel</Tabs.Panel>
  </Tabs.Root>
{:else if mode === 'render-undefined-id'}
  <Tabs.Root defaultValue="one">
    <Tabs.List>
      <Tabs.Tab value="one">
        {#snippet render(props)}
          <button {...props} id={undefined}>Tab</button>
        {/snippet}
      </Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="one">Panel</Tabs.Panel>
  </Tabs.Root>
{:else}
  <Tabs.Root defaultValue={0} {onValueChange}>
    <Tabs.List {activateOnFocus}>
      <Tabs.Tab value={0}>One</Tabs.Tab>
      <Tabs.Tab value={1} disabled={disabledSecond}>Two</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{/if}
