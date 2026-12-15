<script lang="ts">
  import { Combobox } from '../../index.js';
  import { REASONS } from '../../../internals/reasons.js';
  import RootIndexProbes from './RootIndexProbes.svelte';
  import RootBrowserClearActiveButton from './RootBrowserClearActiveButton.svelte';
  import RootBrowserVirtualizedItems from './RootBrowserVirtualizedItems.svelte';

  export type BrowserScenario =
    | 'reopen-single-clear-restore'
    | 'reopen-single-preserve-typed'
    | 'scroll-first-open-no-items'
    | 'scroll-inline-mount-items'
    | 'inline-no-restore-after-blur'
    | 'inline-no-initial-after-blur'
    | 'inline-no-stale-index-filter'
    | 'inline-no-stale-clear'
    | 'controlled-clear-waits-commit'
    | 'inline-multi-toggle'
    | 'inline-prefiltered-selected'
    | 'inline-pointer-after-resolve'
    | 'inline-pointer-cleared-resolve'
    | 'inline-virtualized-mount'
    | 'restore-scroll-on-clear'
    | 'restore-direct-item-reindex'
    | 'scroll-programmatic-filtered'
    | 'virtualized-restore-clear'
    | 'multi-popup-scroll-clear'
    | 'touch-scroll-lock'
    | 'reopen-canceled-mirrored-clear'
    | 'reopen-keep-filter-items-change'
    | 'reopen-typing-keeps-filter'
    | 'reopen-multi-no-reemit-clear'
    | 'reopen-empty-keystroke-items-refresh'
    | 'reopen-controlled-releases-frozen'
    | 'controlled-open-ignores-close'
    | 'reopen-mirrors-selection-blank'
    | 'reopen-preset-input-batch'
    | 'reopen-selection-shows-all'
    | 'multi-reopen-clears-pending-filter'
    | 'multi-reopen-outside-releases-frozen'
    | 'multi-popup-stable-closing'
    | 'multi-popup-stable-input-change-closing'
    | 'multi-popup-clears-deferred-reopen'
    | 'multi-popup-controlled-already-empty'
    | 'scroll-reset-on-query'
    | 'scroll-reset-manual-children'
    | 'scroll-reset-wrapper'
    | 'scroll-reset-skip-clip'
    | 'scroll-reset-autoHighlight'
    | 'scroll-reset-reorder'
    | 'scroll-reset-inline-dialog'
    | 'scroll-no-reset-surrounding-dialog'
    | 'async-controlled-close-interrupted'
    | 'deferred-controlled-close-stable'
    | 'external-form-single'
    | 'external-form-multiple';

  interface Props {
    scenario: BrowserScenario;
    items?: any;
    open?: boolean;
    positionerWidth?: string;
    onItemHighlighted?: (...args: any[]) => void;
    onInputValueChange?: (...args: any[]) => void;
    onScrollToIndex?: (index: number) => void;
    onSubmit?: (event: SubmitEvent) => void;
    onCapturePopupRef?: (el: HTMLElement | null) => void;
  }

  let {
    scenario,
    items,
    open: openProp,
    positionerWidth = 'calc(100vw - 10px)',
    onItemHighlighted,
    onInputValueChange,
    onScrollToIndex,
    onSubmit,
    onCapturePopupRef,
  }: Props = $props();

  const manyItems = Array.from({ length: 50 }, (_, index) => `item-${index}`);
  const filteringItems = Array.from({ length: 50 }, (_, index) =>
    index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
  );
  const items200 = Array.from({ length: 200 }, (_, i) => `item-${String(i).padStart(3, '0')}`);
  const items100 = Array.from({ length: 100 }, (_, i) => `item-${String(i).padStart(3, '0')}`);
  const multiItems100 = Array.from({ length: 100 }, (_, i) => `item ${i}`);
  const items10 = Array.from({ length: 10 }, (_, i) => `item-${i}`);
  const items50 = Array.from({ length: 50 }, (_, i) => `item-${i}`);

  // Local scenario states
  let inlineVal1 = $state<string | null>('banana');
  let inlineVal2 = $state<string | null>(null);
  let renderCount = $state(0);

  // Direct item reindex
  let directQuery = $state('');
  const directVisibleItems = $derived(directQuery ? ['cherry'] : ['apple', 'banana', 'cherry']);

  // Virtualized restore
  let windowStart = $state(80);

  // Reopen animation scenarios
  let ctrlOpen1 = $state(false);
  let ctrlInput1 = $state('');

  let refetchItems = $state(['apple', 'apricot', 'banana']);
  let syncRefreshItems = $state(['apple', 'apricot', 'banana']);

  let ctrlOpen2 = $state(false);

  let mirrorVal = $state<string | null>(null);
  let mirrorInput = $state('');

  let presetOpen = $state(false);
  let presetInput = $state('');

  let emptyCtrlInput = $state('');

  // Manual children scroll reset
  let manualInput = $state('');
  const manualVisibleItems = $derived(
    filteringItems.filter((item) => item.startsWith(manualInput)),
  );

  // Reorder scroll reset
  let reorderInput = $state('');
  const reorderFiltered = $derived(reorderInput === '' ? items10 : [...items10].reverse());

  // Surrounding dialog container
  let dialogEl = $state<HTMLDivElement | null>(null);

  // Async controlled close interrupted
  let popupRefEl = $state<HTMLElement | null | undefined>(null);
  $effect(() => {
    onCapturePopupRef?.(popupRefEl ?? null);
  });

  // Deferred controlled close
  let deferredOpen = $state(true);
  let deferredTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    return () => {
      if (deferredTimer) clearTimeout(deferredTimer);
    };
  });
</script>

{#if scenario === 'reopen-single-clear-restore'}
  <Combobox.Root items={['Apple', 'Banana']} defaultValue="Banana">
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <RootIndexProbes which="selected" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.Empty>No matches</Combobox.Empty>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-single-preserve-typed'}
  <Combobox.Root items={['Apple', 'Banana']}>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.Empty>No matches</Combobox.Empty>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-first-open-no-items'}
  <Combobox.Root defaultValue="banana">
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-inline-mount-items'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    inline
    bind:open={() => true, () => {}}
    defaultValue="banana"
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-no-restore-after-blur'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    inline
    bind:open={() => true, () => {}}
    bind:value={() => inlineVal1, () => {}}
    onValueChange={(v) => {
      inlineVal1 = v;
    }}
  >
    <Combobox.Input data-testid="input" />
    <button type="button" onclick={() => (inlineVal1 = 'cherry')}>Change value</button>
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-no-initial-after-blur'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    inline
    bind:open={() => true, () => {}}
    bind:value={() => inlineVal2, () => {}}
    onValueChange={(v) => {
      inlineVal2 = v;
    }}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
  <button type="button">Blur target</button>
  <button type="button" onclick={() => (inlineVal2 = 'banana')}>Resolve selection</button>
{:else if scenario === 'inline-no-stale-index-filter'}
  <Combobox.Root
    items={['apple', 'banana', 'blueberry', 'cherry']}
    inline
    bind:open={() => true, () => {}}
    defaultValue="banana"
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-no-stale-clear'}
  <Combobox.Root
    items={['apple', 'banana', 'blueberry', 'cherry']}
    inline
    bind:open={() => true, () => {}}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'controlled-clear-waits-commit'}
  <Combobox.Root
    items={['apple', 'banana', 'blueberry', 'cherry']}
    defaultValue="banana"
    bind:inputValue={() => 'b', () => {}}
    onInputValueChange={() => {}}
    defaultOpen
  >
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <RootBrowserClearActiveButton />
          <button type="button" onclick={() => (renderCount += 1)} data-render={renderCount}>
            Rerender
          </button>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'inline-multi-toggle'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry', 'date', 'elderberry']}
    inline
    bind:open={() => true, () => {}}
    multiple
    defaultValue={['apple', 'date']}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-prefiltered-selected'}
  <Combobox.Root
    items={['b0', 'sel', 'b1', 'b2', 'b3']}
    inline
    bind:open={() => true, () => {}}
    defaultValue="sel"
    defaultInputValue="b"
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-pointer-after-resolve' || scenario === 'inline-pointer-cleared-resolve'}
  <Combobox.Root {items} inline bind:open={() => true, () => {}} defaultValue="banana">
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(it: string)}
        <Combobox.Item value={it}>{it}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'inline-virtualized-mount'}
  <Combobox.Root
    items={items50}
    inline
    bind:open={() => true, () => {}}
    virtualized
    defaultValue="item-30"
    {onItemHighlighted}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#each items50 as it, idx (it)}
        <Combobox.Item value={it} index={idx}>{it}</Combobox.Item>
      {/each}
    </Combobox.List>
  </Combobox.Root>
{:else if scenario === 'restore-scroll-on-clear'}
  <Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="banana">
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'restore-direct-item-reindex'}
  <Combobox.Root
    onInputValueChange={(q) => {
      directQuery = q;
    }}
    defaultValue="banana"
    defaultOpen
    autoHighlight
    {onItemHighlighted}
  >
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#each directVisibleItems as it (it)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-programmatic-filtered'}
  <Combobox.Root items={items200} defaultValue="item-180" autoHighlight>
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List data-testid="list" style="max-height: 100px; overflow: auto;">
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'virtualized-restore-clear'}
  <Combobox.Root
    items={items100}
    defaultValue="item-080"
    virtualized
    onItemHighlighted={(it, { index }) => {
      if (it) {
        onScrollToIndex?.(index);
        queueMicrotask(() => {
          windowStart = index;
        });
      }
    }}
  >
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            <RootBrowserVirtualizedItems
              totalItemsCount={items100.length}
              {windowStart}
              setWindowStart={(next) => {
                windowStart = next;
              }}
            />
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-popup-scroll-clear'}
  <Combobox.Root items={multiItems100} multiple defaultValue={['item 90', 'item 80']}>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <RootIndexProbes which="active" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'touch-scroll-lock'}
  <Combobox.Root modal items={['Apple']}>
    <Combobox.Input />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner data-testid="positioner" style={`width: ${positionerWidth};`}>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="Apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-canceled-mirrored-clear'}
  <button type="button" data-testid="open" onclick={() => (ctrlOpen1 = true)}>Open</button>
  <Combobox.Root
    items={['apple', 'apricot', 'banana']}
    bind:open={() => ctrlOpen1, () => {}}
    onOpenChange={(next) => (ctrlOpen1 = next)}
    onValueChange={(val: string | null) => (ctrlInput1 = val ?? '')}
    bind:inputValue={() => ctrlInput1, () => {}}
    onInputValueChange={(val, details) => {
      if (details.reason === REASONS.inputClear) {
        details.cancel();
      } else {
        ctrlInput1 = val;
      }
    }}
  >
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-keep-filter-items-change'}
  <button
    type="button"
    data-testid="refetch"
    onclick={() => {
      refetchItems = [...refetchItems];
    }}
  >
    refetch
  </button>
  <Combobox.Root items={refetchItems}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-typing-keeps-filter'}
  <Combobox.Root items={['apple', 'apricot', 'banana']} defaultValue="apple">
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-multi-no-reemit-clear'}
  <Combobox.Root multiple items={['apple', 'apricot', 'banana']} {onInputValueChange}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-empty-keystroke-items-refresh'}
  <Combobox.Root
    items={syncRefreshItems}
    defaultValue="apple"
    onInputValueChange={() => {
      syncRefreshItems = [...syncRefreshItems];
    }}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-controlled-releases-frozen'}
  <button type="button" data-testid="reopen" onclick={() => (ctrlOpen2 = true)}>Reopen</button>
  <Combobox.Root
    multiple
    items={['apple', 'apricot', 'banana']}
    bind:open={() => ctrlOpen2, () => {}}
    onOpenChange={(next) => (ctrlOpen2 = next)}
    {onInputValueChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'controlled-open-ignores-close'}
  <Combobox.Root
    multiple
    items={['apple', 'apricot', 'banana']}
    bind:open={() => true, () => {}}
    onOpenChange={() => {}}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-mirrors-selection-blank'}
  <Combobox.Root
    items={['apple', 'apricot', 'banana']}
    bind:value={() => mirrorVal, () => {}}
    onValueChange={(next: string | null) => {
      mirrorVal = next;
      mirrorInput = next ?? '';
    }}
    bind:inputValue={() => mirrorInput, () => {}}
    onInputValueChange={(next) => (mirrorInput = next)}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-preset-input-batch'}
  <button
    type="button"
    data-testid="preset"
    onclick={() => {
      presetInput = 'banana';
      presetOpen = true;
    }}
  >
    preset
  </button>
  <Combobox.Root
    items={['apple', 'apricot', 'banana']}
    bind:open={() => presetOpen, () => {}}
    onOpenChange={(next) => (presetOpen = next)}
    bind:inputValue={() => presetInput, () => {}}
    onInputValueChange={(val, details) => {
      onInputValueChange?.(val, details.reason);
      presetInput = val;
    }}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'reopen-selection-shows-all'}
  <Combobox.Root items={['apple', 'apricot', 'banana']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-reopen-clears-pending-filter'}
  <Combobox.Root multiple items={['apple', 'apricot', 'banana']} {onInputValueChange}>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-reopen-outside-releases-frozen'}
  <Combobox.Root multiple items={['apple', 'apricot', 'banana']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-popup-stable-closing' || scenario === 'multi-popup-clears-deferred-reopen'}
  <Combobox.Root multiple items={['apple', 'apricot', 'banana']}>
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup" aria-label="Fruits">
          <Combobox.Input data-testid="input" />
          <Combobox.Empty>No matches</Combobox.Empty>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-popup-stable-input-change-closing'}
  <Combobox.Root multiple items={['apple', 'apricot', 'banana']}>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'multi-popup-controlled-already-empty'}
  <Combobox.Root
    multiple
    items={['apple', 'banana']}
    bind:inputValue={() => emptyCtrlInput, () => {}}
    onInputValueChange={(val) => {
      onInputValueChange?.(val);
      emptyCtrlInput = val;
    }}
    onOpenChange={(next) => {
      if (!next) {
        emptyCtrlInput = '';
      }
    }}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-on-query'}
  <Combobox.Root items={filteringItems}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List style="max-height: 100px; overflow-y: auto;">
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-manual-children'}
  <Combobox.Root
    bind:inputValue={() => manualInput, () => {}}
    onInputValueChange={(val) => (manualInput = val)}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List style="max-height: 100px; overflow-y: auto;">
            {#each manualVisibleItems as it (it)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-wrapper'}
  <Combobox.Root items={manyItems}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <div data-testid="viewport" style="max-height: 100px; overflow-y: auto;">
            <Combobox.List style="overflow-y: auto;">
              {#snippet item(it: string)}
                <Combobox.Item value={it}>{it}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </div>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-skip-clip'}
  <Combobox.Root items={manyItems}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <div data-testid="viewport" style="height: 100px; overflow-y: auto;">
            <div style="overflow-y: clip;">
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </div>
          </div>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-autoHighlight'}
  <Combobox.Root items={manyItems} autoHighlight>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List style="max-height: 100px; overflow-y: auto;">
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-reorder'}
  <Combobox.Root
    filteredItems={reorderFiltered}
    bind:inputValue={() => reorderInput, () => {}}
    onInputValueChange={(val) => (reorderInput = val)}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List style="max-height: 60px; overflow-y: auto;">
            {#snippet item(it: string)}
              <Combobox.Item value={it} style="height: 24px;">{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'scroll-reset-inline-dialog'}
  <Combobox.Root items={manyItems} inline bind:open={() => true, () => {}}>
    <div
      role="dialog"
      data-testid="dialog"
      style="height: 80px; overflow-y: auto; overflow-anchor: none;"
    >
      <div style="height: 100px;"></div>
      <Combobox.Input data-testid="input" />
      <div data-testid="viewport" style="height: 100px; overflow-y: auto;">
        <Combobox.List>
          {#snippet item(it: string)}
            <Combobox.Item value={it}>{it}</Combobox.Item>
          {/snippet}
        </Combobox.List>
      </div>
    </div>
  </Combobox.Root>
{:else if scenario === 'scroll-no-reset-surrounding-dialog'}
  <Combobox.Root items={manyItems} bind:open={() => true, () => {}}>
    <div
      bind:this={dialogEl}
      role="dialog"
      data-testid="dialog"
      style="height: 80px; overflow-y: auto; overflow-anchor: none;"
    >
      <div style="height: 100px;"></div>
      <Combobox.Input data-testid="input" />
      {#if dialogEl}
        <Combobox.Portal container={dialogEl}>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {#snippet item(it: string)}
                  <Combobox.Item value={it}>{it}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      {/if}
    </div>
  </Combobox.Root>
{:else if scenario === 'async-controlled-close-interrupted'}
  <Combobox.Root {items} bind:open={() => openProp ?? true, () => {}} autoHighlight>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup bind:ref={popupRefEl}>
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'deferred-controlled-close-stable'}
  <Combobox.Root
    items={['Apple', 'Apricot', 'Banana']}
    bind:open={() => deferredOpen, () => {}}
    onOpenChange={(nextOpen) => {
      if (!nextOpen) {
        deferredTimer = setTimeout(() => {
          deferredOpen = false;
        }, 50);
      }
    }}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup" class="animation-test-popup">
          <Combobox.List>
            {#snippet item(it: string)}
              <Combobox.Item value={it}>{it}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'external-form-single'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Combobox.Root
    name="country"
    form="external-form"
    {items}
    itemToStringLabel={(item: any) => item.label}
    itemToStringValue={(item: any) => item.code}
    defaultValue={items[0]}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if scenario === 'external-form-multiple'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Combobox.Root
    multiple
    name="countries"
    form="external-form"
    {items}
    itemToStringLabel={(item: any) => item.label}
    itemToStringValue={(item: any) => item.code}
    defaultValue={[items[0], items[2]]}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(it: any)}
              <Combobox.Item value={it}>{it.label}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
