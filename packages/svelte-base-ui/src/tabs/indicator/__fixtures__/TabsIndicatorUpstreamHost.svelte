<script lang="ts">
  import { Tabs } from '../../index.js';
  import { CSPProvider } from '../../../csp-provider/index.js';
  import type { StyleProperties } from '../../../types/index.js';
  import type { TabsIndicatorState, TabsTabValue } from '../../types.js';

  const STYLED_INDICATOR_CSS = `
    [data-testid="bubble"] {
      position: absolute;
      top: 0;
      left: 0;
      width: var(--active-tab-width);
      height: var(--active-tab-height);
      transform: translate(var(--active-tab-left), var(--active-tab-top));
    }
  `;

  let {
    mode = 'basic',
    value = 2,
    rootStyle,
    wrapperStyle,
    tabsListStyle = { display: 'flex', position: 'relative' },
    tab3Style,
    asAnchor = false,
    insertedTabWidth = null,
    nonce,
    onIndicatorState,
    onRenderSpy,
  }: {
    mode?:
      | 'missing'
      | 'null'
      | 'basic'
      | 'resize'
      | 'transformed-scroll'
      | 'inner-scroller'
      | 'transformed'
      | 'tab-transform'
      | 'sibling-resize'
      | 'swap-element'
      | 'scale-zero'
      | 'insert-tab'
      | 'multi-indicator'
      | 'perf'
      | 'prehydration';
    value?: TabsTabValue;
    rootStyle?: StyleProperties;
    wrapperStyle?: StyleProperties;
    tabsListStyle?: StyleProperties;
    tab3Style?: StyleProperties;
    asAnchor?: boolean;
    insertedTabWidth?: number | null;
    nonce?: string;
    onIndicatorState?: (state: TabsIndicatorState) => void;
    onRenderSpy?: () => void;
  } = $props();

  function recordState(state: TabsIndicatorState): string {
    onIndicatorState?.(state);
    return '';
  }

  function trackRender(): string {
    onRenderSpy?.();
    return '';
  }
</script>

{#if mode === 'missing'}
  <Tabs.Root bind:value={() => 'missing', () => {}}>
    <Tabs.List>
      <Tabs.Tab value="one">One</Tabs.Tab>
      <Tabs.Indicator>
        {#snippet render(props, state)}
          <span data-testid="bubble" {...props}>{recordState(state)}</span>
        {/snippet}
      </Tabs.Indicator>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'null'}
  <Tabs.Root bind:value={() => null, () => {}}>
    <Tabs.List>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'resize'}
  <Tabs.Root bind:value={() => 1, () => {}} style={rootStyle}>
    <Tabs.List style={{ display: 'flex' }}>
      <Tabs.Tab value={1} style={{ flex: '1 1 auto' }}>One</Tabs.Tab>
      <Tabs.Tab value={2} style={{ flex: '1 1 auto' }}>Two</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'transformed-scroll'}
  <div style="transform: scale(1.5)">
    <Tabs.Root bind:value={() => 3, () => {}}>
      <Tabs.List
        data-testid="tab-list"
        style={{
          width: '240px',
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          border: '6px solid black',
          padding: '4px',
        }}
      >
        <Tabs.Tab value={1} style={{ flex: '0 0 120px' }}>One</Tabs.Tab>
        <Tabs.Tab value={2} style={{ flex: '0 0 120px' }}>Two</Tabs.Tab>
        <Tabs.Tab value={3} style={{ flex: '0 0 120px' }}>Three</Tabs.Tab>
        <Tabs.Tab value={4} style={{ flex: '0 0 120px' }}>Four</Tabs.Tab>
        <Tabs.Tab value={5} style={{ flex: '0 0 120px' }}>Five</Tabs.Tab>
        <Tabs.Indicator data-testid="bubble" />
      </Tabs.List>
    </Tabs.Root>
  </div>
{:else if mode === 'inner-scroller'}
  {@html `<style>${STYLED_INDICATOR_CSS}</style>`}
  <Tabs.Root bind:value={() => 3, () => {}}>
    <Tabs.List style={{ display: 'flex', position: 'relative' }}>
      <div data-testid="scroller" style="display: flex; width: 200px; overflow-x: auto;">
        <Tabs.Tab value={1} style={{ width: '80px', height: '32px', flexShrink: 0 }}>One</Tabs.Tab>
        <Tabs.Tab value={2} style={{ width: '80px', height: '32px', flexShrink: 0 }}>Two</Tabs.Tab>
        <Tabs.Tab value={3} style={{ width: '80px', height: '32px', flexShrink: 0 }}>
          Three
        </Tabs.Tab>
      </div>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'transformed'}
  {@html `<style>${STYLED_INDICATOR_CSS}</style>`}
  <div
    style={Object.entries(wrapperStyle ?? {})
      .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${v}`)
      .join('; ')}
  >
    <Tabs.Root bind:value={() => 3, () => {}}>
      <Tabs.List style={tabsListStyle}>
        <Tabs.Tab value={1} style={{ width: '80px', height: '32px' }}>One</Tabs.Tab>
        <Tabs.Tab value={2} style={{ width: '80px', height: '32px' }}>Two</Tabs.Tab>
        <Tabs.Tab value={3} style={{ width: '80px', height: '32px' }}>Three</Tabs.Tab>
        <Tabs.Indicator data-testid="bubble" />
      </Tabs.List>
    </Tabs.Root>
  </div>
{:else if mode === 'tab-transform'}
  {@html `<style>${STYLED_INDICATOR_CSS}</style>`}
  <Tabs.Root bind:value={() => 3, () => {}}>
    <Tabs.List style={{ display: 'flex', position: 'relative' }}>
      <Tabs.Tab value={1} style={{ width: '80px', height: '32px' }}>One</Tabs.Tab>
      <Tabs.Tab value={2} style={{ width: '80px', height: '32px' }}>Two</Tabs.Tab>
      <Tabs.Tab value={3} style={tab3Style}>Three</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'sibling-resize'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List
      data-testid="tab-list"
      style={{ width: '300px', display: 'flex', overflow: 'hidden' }}
    >
      <Tabs.Tab data-testid="first-tab" value={1} style={{ width: '100px', flexShrink: 0 }}>
        One
      </Tabs.Tab>
      <Tabs.Tab value={2} style={{ width: '100px', flexShrink: 0 }}>Two</Tabs.Tab>
      <Tabs.Tab value={3} style={{ width: '100px', flexShrink: 0 }}>Three</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'swap-element'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List
      data-testid="tab-list"
      style={{ width: '300px', display: 'flex', overflow: 'hidden' }}
    >
      {#if asAnchor}
        <Tabs.Tab
          data-testid="first-tab"
          value={1}
          nativeButton={false}
          style={{ width: '100px', flexShrink: 0 }}
        >
          {#snippet render(props)}
            <a href="#one" {...props}>One</a>
          {/snippet}
        </Tabs.Tab>
      {:else}
        <Tabs.Tab
          data-testid="first-tab"
          value={1}
          nativeButton={true}
          style={{ width: '100px', flexShrink: 0 }}
        >
          One
        </Tabs.Tab>
      {/if}
      <Tabs.Tab value={2} style={{ width: '100px', flexShrink: 0 }}>Two</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'scale-zero'}
  <div style="transform: scale(0)">
    <Tabs.Root bind:value={() => 2, () => {}}>
      <Tabs.List
        data-testid="tab-list"
        style={{ position: 'relative', width: '300px', display: 'flex', overflow: 'hidden' }}
      >
        <Tabs.Tab value={1} style={{ width: '100px', flexShrink: 0 }}>One</Tabs.Tab>
        <Tabs.Tab value={2} style={{ width: '100px', flexShrink: 0 }}>Two</Tabs.Tab>
        <Tabs.Indicator data-testid="bubble" />
      </Tabs.List>
    </Tabs.Root>
  </div>
{:else if mode === 'insert-tab'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List
      data-testid="tab-list"
      style={{ width: '320px', display: 'flex', overflow: 'hidden' }}
    >
      {#if insertedTabWidth != null}
        <Tabs.Tab
          data-testid="inserted-tab"
          value={0}
          style={{ width: `${insertedTabWidth}px`, flexShrink: 0 }}
        >
          Inserted
        </Tabs.Tab>
      {/if}
      <Tabs.Tab value={1} style={{ width: '100px', flexShrink: 0 }}>One</Tabs.Tab>
      <Tabs.Tab value={2} style={{ width: '100px', flexShrink: 0 }}>Two</Tabs.Tab>
      <Tabs.Tab value={3} style={{ width: '100px', flexShrink: 0 }}>Three</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'multi-indicator'}
  <Tabs.Root bind:value={() => 2, () => {}}>
    <Tabs.List
      data-testid="tab-list"
      style={{ width: '300px', display: 'flex', overflow: 'hidden' }}
    >
      <Tabs.Tab data-testid="first-tab" value={1} style={{ width: '100px', flexShrink: 0 }}>
        One
      </Tabs.Tab>
      <Tabs.Tab value={2} style={{ width: '100px', flexShrink: 0 }}>Two</Tabs.Tab>
      <Tabs.Tab value={3} style={{ width: '100px', flexShrink: 0 }}>Three</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble-1" />
      <Tabs.Indicator data-testid="bubble-2" />
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'perf'}
  <Tabs.Root bind:value={() => 50, () => {}}>
    <Tabs.List
      data-testid="tab-list"
      style={{ width: '1200px', display: 'flex', overflow: 'hidden' }}
    >
      {#each Array.from({ length: 100 }, (_, i) => i + 1) as num (num)}
        <Tabs.Tab data-testid={`tab-${num}`} value={num} style={{ width: '120px', flexShrink: 0 }}>
          {num}
        </Tabs.Tab>
      {/each}
      <Tabs.Indicator data-testid="bubble">
        {#snippet render(props, state)}
          <span {...props}>{void state.activeTabPosition?.left}{trackRender()}</span>
        {/snippet}
      </Tabs.Indicator>
    </Tabs.List>
  </Tabs.Root>
{:else if mode === 'prehydration'}
  {#if nonce}
    <CSPProvider {nonce}>
      <Tabs.Root bind:value={() => 1, () => {}}>
        <Tabs.List>
          <Tabs.Tab value={1}>One</Tabs.Tab>
          <Tabs.Indicator renderBeforeHydration />
        </Tabs.List>
      </Tabs.Root>
    </CSPProvider>
  {:else}
    <Tabs.Root bind:value={() => 1, () => {}}>
      <Tabs.List>
        <Tabs.Tab value={1}>One</Tabs.Tab>
        <Tabs.Indicator renderBeforeHydration />
      </Tabs.List>
    </Tabs.Root>
  {/if}
{:else}
  <Tabs.Root bind:value={() => value, () => {}}>
    <Tabs.List>
      <Tabs.Tab value={1}>One</Tabs.Tab>
      <Tabs.Tab value={2}>Two</Tabs.Tab>
      <Tabs.Tab value={3}>Three</Tabs.Tab>
      <Tabs.Indicator data-testid="bubble" />
    </Tabs.List>
  </Tabs.Root>
{/if}
