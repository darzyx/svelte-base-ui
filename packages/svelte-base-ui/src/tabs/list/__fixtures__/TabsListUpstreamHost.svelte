<script lang="ts">
  import { Tabs } from '../../index.js';
  import type { TabsTabValue } from '../../types.js';

  interface TabItem {
    value: TabsTabValue;
    label?: string;
    disabled?: boolean;
    hidden?: boolean;
    nativeDisabled?: boolean;
  }

  let {
    mode = 'basic',
    value,
    defaultValue,
    loopFocus = true,
    ariaLabel,
    ariaLabelledBy,
    headingText,
    tabs = [],
    showFirstTab = true,
    showMiddleTab = true,
    showSelectedTab = true,
  }: {
    mode?:
      | 'basic'
      | 'labelled'
      | 'remove-middle'
      | 'remove-selected'
      | 'remove-first'
      | 'remove-successor';
    value?: TabsTabValue;
    defaultValue?: TabsTabValue;
    loopFocus?: boolean;
    ariaLabel?: string;
    ariaLabelledBy?: string;
    headingText?: string;
    tabs?: TabItem[];
    showFirstTab?: boolean;
    showMiddleTab?: boolean;
    showSelectedTab?: boolean;
  } = $props();
</script>

{#if mode === 'labelled'}
  {#if headingText}
    <h3 id={ariaLabelledBy}>{headingText}</h3>
  {/if}
  <Tabs.Root {defaultValue}>
    <Tabs.List aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      <Tabs.Tab value={0} />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'remove-middle'}
  <Tabs.Root defaultValue={0}>
    <Tabs.List>
      <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      {#if showMiddleTab}
        <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      {/if}
      <Tabs.Tab value={2} hidden>Tab 2</Tabs.Tab>
      <Tabs.Tab value={3}>Tab 3</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'remove-selected'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List>
      <Tabs.Tab value={0} disabled>Tab 0</Tabs.Tab>
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      {#if showSelectedTab}
        <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
      {/if}
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'remove-first'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List>
      {#if showFirstTab}
        <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      {/if}
      <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'remove-successor'}
  <Tabs.Root bind:value={() => 1, () => {}}>
    <Tabs.List>
      {#if showFirstTab}
        <Tabs.Tab value={0}>Tab 0</Tabs.Tab>
      {/if}
      {#if showSelectedTab}
        <Tabs.Tab value={1}>Tab 1</Tabs.Tab>
      {/if}
      <Tabs.Tab value={2}>Tab 2</Tabs.Tab>
      <Tabs.Tab value={3}>Tab 3</Tabs.Tab>
    </Tabs.List>
  </Tabs.Root>
{:else if value !== undefined}
  <Tabs.Root bind:value={() => value, () => {}}>
    <Tabs.List {loopFocus}>
      {#each tabs as tab (tab.value)}
        {#if tab.nativeDisabled}
          <Tabs.Tab value={tab.value}>
            {#snippet render(props)}
              <button type="button" {...props} disabled>{tab.label ?? ''}</button>
            {/snippet}
          </Tabs.Tab>
        {:else}
          <Tabs.Tab value={tab.value} disabled={tab.disabled} hidden={tab.hidden}>
            {tab.label ?? ''}
          </Tabs.Tab>
        {/if}
      {/each}
    </Tabs.List>
  </Tabs.Root>
{:else}
  <Tabs.Root {defaultValue}>
    <Tabs.List {loopFocus}>
      {#each tabs as tab (tab.value)}
        <Tabs.Tab value={tab.value} disabled={tab.disabled} hidden={tab.hidden}>
          {tab.label ?? ''}
        </Tabs.Tab>
      {/each}
    </Tabs.List>
  </Tabs.Root>
{/if}
