<script lang="ts">
  import { Select } from '../index.js';

  let {
    mode = 'dyn-skip-null',
    onValueChange = undefined,
    value: valueProp = undefined,
    replaceA = false,
    trimmed = false,
    onTriggerRender = undefined,
  }: {
    mode?:
      | 'dyn-skip-null'
      | 'dyn-unselect-removed'
      | 'dyn-replace-same-count'
      | 'dyn-replace-all-same-count'
      | 'dyn-reorder'
      | 'dyn-reset-to-default'
      | 'dyn-controlled-removed'
      | 'dyn-fallback-null-uncontrolled'
      | 'dyn-fallback-null-controlled'
      | 'ta-label-differs'
      | 'ta-new-search-after-blur'
      | 'ta-skip-disabled-closed'
      | 'ta-items-provided-closed'
      | 'ta-only-match-disabled'
      | 'ta-disabled-double-letter'
      | 'ta-first-match-after-reset'
      | 'ta-no-jump-after-reset'
      | 'multi-remove-missing'
      | 'multi-replace-same-count'
      | 'multi-allow'
      | 'multi-keep-on-add'
      | 'multi-deselect'
      | 'multi-controlled-update-open'
      | 'multi-keep-active-on-deselect'
      | 'multi-highlight-rendered-order'
      | 'multi-re-elect-anchor-in-place'
      | 'multi-move-anchor-on-leave'
      | 'multi-re-anchor-backwards'
      | 'multi-anchor-keyboard'
      | 'multi-continue-arrows'
      | 'multi-keep-highlight-keyboard-deselect'
      | 'multi-anchor-groups'
      | 'multi-default-array'
      | 'multi-serialize-form'
      | 'multi-serialize-empty'
      | 'multi-required-filled'
      | 'multi-required-empty'
      | 'multi-no-close'
      | 'single-close'
      | 'multi-value-prop-update'
      | 'eq-comparator'
      | 'eq-initial-open'
      | 'eq-first-arg-multiple'
      | 'hover-default'
      | 'hover-disabled'
      | 'groups-nav'
      | 'opening-no-carry-arrow-up'
      | 'trigger-render-cost';
    onValueChange?: ((value: any, details: any) => void) | undefined;
    value?: any;
    replaceA?: boolean;
    trimmed?: boolean;
    onTriggerRender?: (() => void) | undefined;
  } = $props();

  let itemsFiltered = $state(false);
  let dynItems = $state(['a', 'b', 'c']);
  let dynSelected = $state<string | null>('a');
  let dynValC = $state<string | null>('c');

  let taVal = $state<string | null>(null);
  let taDogVal = $state<string | null>('dog');

  let multiItems = $state(['a', 'b', 'c']);
  let multiAddItems = $state(['a', 'b']);
  let multiValAC = $state<string[]>(['a', 'c']);
  let multiValEmpty = $state<string[]>([]);
  let multiValAB = $state<string[]>(['a', 'b']);

  let openingVal = $state<string | null>('b');

  const anchorOptions = [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }];
  const users = [
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
  ];
  const usersWithSource = [
    { id: 1, name: 'Alice', source: 'item' },
    { id: 2, name: 'Bob', source: 'item' },
  ];

  // Fresh comparer identity whenever valueProp changes (mirrors React inline comparer)
  const freshComparer = $derived.by(() => {
    void valueProp;
    return (a: { id: number }, b: { id: number }) => a.id === b.id;
  });

  function countRender(): string {
    onTriggerRender?.();
    return '';
  }
</script>

{#if mode === 'dyn-skip-null'}
  <Select.Root
    onOpenChange={(newOpen) => {
      if (newOpen) {
        setTimeout(() => {
          itemsFiltered = true;
        }, 0);
      }
    }}
    onOpenChangeComplete={(newOpen) => {
      if (!newOpen) {
        itemsFiltered = false;
      }
    }}
  >
    <Select.Trigger>Toggle</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item>Add to Library</Select.Item>
          {#if !itemsFiltered}
            <Select.Item>Add to Playlist</Select.Item>
            <Select.Item>Play Next</Select.Item>
            <Select.Item>Play Last</Select.Item>
          {/if}
          <Select.Item>Favorite</Select.Item>
          <Select.Item>Share</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'dyn-unselect-removed'}
  <div>
    <button onclick={() => (dynItems = dynItems.filter((item) => item !== 'a'))}>Remove</button>
    <button onclick={() => (dynItems = ['a', 'b', 'c'])}>Add</button>
    <div data-testid="value">{dynSelected ?? ''}</div>
    <Select.Root bind:value={dynSelected}>
      <Select.Trigger>Toggle</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'dyn-replace-same-count'}
  <div>
    <Select.Root
      bind:value={dynValC}
      onValueChange={(next, details) => onValueChange?.(next, details)}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="swap" onclick={() => (dynItems = ['a', 'b', 'd'])}>Swap C for D</button>
  </div>
{:else if mode === 'dyn-replace-all-same-count'}
  <div>
    <Select.Root
      bind:value={dynValC}
      onValueChange={(next, details) => onValueChange?.(next, details)}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="swap" onclick={() => (dynItems = ['x', 'y', 'z'])}>Swap all</button>
  </div>
{:else if mode === 'dyn-reorder'}
  <div>
    <Select.Root
      bind:value={dynValC}
      onValueChange={(next, details) => onValueChange?.(next, details)}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="reorder" onclick={() => (dynItems = ['c', 'a', 'b'])}>Reorder</button>
  </div>
{:else if mode === 'dyn-reset-to-default'}
  <div>
    <Select.Root defaultValue="b">
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as it (it)}
              <Select.Item value={it}>{it}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="remove-c" onclick={() => (dynItems = dynItems.filter((i) => i !== 'c'))}>
      Remove C
    </button>
  </div>
{:else if mode === 'dyn-controlled-removed'}
  <div>
    <Select.Root bind:value={dynValC}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as it (it)}
              <Select.Item value={it}>{it}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="remove-c" onclick={() => (dynItems = dynItems.filter((i) => i !== 'c'))}>
      Remove C
    </button>
  </div>
{:else if mode === 'dyn-fallback-null-uncontrolled'}
  <div>
    <Select.Root defaultValue="b">
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as it (it)}
              <Select.Item value={it}>{it}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="remove-b" onclick={() => (dynItems = dynItems.filter((i) => i !== 'b'))}>
      Remove B
    </button>
    <button data-testid="remove-c" onclick={() => (dynItems = dynItems.filter((i) => i !== 'c'))}>
      Remove C
    </button>
  </div>
{:else if mode === 'dyn-fallback-null-controlled'}
  <div>
    <Select.Root bind:value={dynValC}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each dynItems as it (it)}
              <Select.Item value={it}>{it}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="remove-b" onclick={() => (dynItems = dynItems.filter((i) => i !== 'b'))}>
      Remove B
    </button>
    <button data-testid="remove-c" onclick={() => (dynItems = dynItems.filter((i) => i !== 'c'))}>
      Remove C
    </button>
  </div>
{:else if mode === 'ta-label-differs'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="us" label="United States">
            <Select.ItemText>Option 1</Select.ItemText>
          </Select.Item>
          <Select.Item value="fr" label="France">
            <Select.ItemText>Option 2</Select.ItemText>
          </Select.Item>
          <Select.Item value="ca" label="Canada">
            <Select.ItemText>Option 3</Select.ItemText>
          </Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-new-search-after-blur'}
  <div>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="apple">apple</Select.Item>
            <Select.Item value="banana">banana</Select.Item>
            <Select.Item value="avocado">avocado</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="outside">outside</button>
  </div>
{:else if mode === 'ta-skip-disabled-closed'}
  <Select.Root bind:value={taVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apricot" disabled>apricot</Select.Item>
          <Select.Item value="avocado">avocado</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-items-provided-closed'}
  <Select.Root items={{ apple: 'Apple', cherry: 'Cherry' }} bind:value={taVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
          <Select.Item value="cherry">Cherry</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-only-match-disabled'}
  <Select.Root bind:value={taVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="cherry">cherry</Select.Item>
          <Select.Item value="banana" disabled>banana</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-disabled-double-letter'}
  <Select.Root bind:value={taVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="aaron" disabled>aaron</Select.Item>
          <Select.Item value="apple">apple</Select.Item>
          <Select.Item value="avocado">avocado</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-first-match-after-reset'}
  <button data-testid="reset" onclick={() => (taVal = null)}>Reset</button>
  <Select.Root bind:value={taVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a1">A1</Select.Item>
          <Select.Item value="a2">A2</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-no-jump-after-reset'}
  <button data-testid="set-car" onclick={() => (taDogVal = 'car')}>Set car</button>
  <Select.Root bind:value={taDogVal}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="car">car</Select.Item>
          <Select.Item value="cat">cat</Select.Item>
          <Select.Item value="dog">dog</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-remove-missing'}
  <div>
    <Select.Root multiple defaultValue={['a', 'c']}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each multiItems as it (it)}
              <Select.Item value={it}>{it}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button
      data-testid="remove-a"
      onclick={() => (multiItems = multiItems.filter((i) => i !== 'a'))}
    >
      Remove A
    </button>
    <button
      data-testid="remove-c"
      onclick={() => (multiItems = multiItems.filter((i) => i !== 'c'))}
    >
      Remove C
    </button>
  </div>
{:else if mode === 'multi-replace-same-count'}
  <div>
    <Select.Root
      multiple
      defaultOpen
      bind:value={multiValAC}
      onValueChange={(nextValue, details) => onValueChange?.(nextValue, details)}
    >
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each multiItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button onclick={() => (multiItems = ['a', 'b', 'd'])}>Replace C with D</button>
  </div>
{:else if mode === 'multi-allow'}
  <Select.Root
    multiple
    bind:value={multiValEmpty}
    onValueChange={(newValue, details) => onValueChange?.(newValue, details)}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-keep-on-add'}
  <div>
    <Select.Root multiple bind:open={() => true, () => {}} defaultValue={['a']} {onValueChange}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each multiAddItems as item (item)}
              <Select.Item value={item}>{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button data-testid="add" onclick={() => (multiAddItems = [...multiAddItems, 'c'])}>
      Add C
    </button>
  </div>
{:else if mode === 'multi-deselect'}
  <Select.Root
    multiple
    bind:value={multiValAB}
    onValueChange={(newValue, details) => onValueChange?.(newValue, details)}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-controlled-update-open' || mode === 'multi-value-prop-update'}
  <Select.Root multiple value={valueProp}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-keep-active-on-deselect'}
  <Select.Root multiple value={['a']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-highlight-rendered-order'}
  <Select.Root multiple defaultValue={['b', 'a', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-re-elect-anchor-in-place'}
  <Select.Root multiple defaultValue={['a', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value={replaceA ? 'x' : 'a'}>{replaceA ? 'x' : 'a'}</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-move-anchor-on-leave'}
  <Select.Root multiple defaultValue={['a', 'b', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#if !trimmed}
            <Select.Item value="a">a</Select.Item>
          {/if}
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-re-anchor-backwards'}
  <Select.Root multiple value={valueProp} isItemEqualToValue={freshComparer}>
    <Select.Trigger data-testid="trigger">
      <Select.Value>value</Select.Value>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each anchorOptions as option (option.id)}
            <Select.Item value={option}>
              <Select.ItemText>{`opt-${option.id}`}</Select.ItemText>
            </Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-anchor-keyboard' || mode === 'multi-keep-highlight-keyboard-deselect'}
  <Select.Root multiple defaultValue={['b', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-continue-arrows'}
  <Select.Root multiple defaultValue={['b', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
          <Select.Item value="d">d</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-anchor-groups'}
  <Select.Root multiple defaultValue={['spinach', 'plum']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Group>
            <Select.GroupLabel>Vegetables</Select.GroupLabel>
            <Select.Item value="artichoke">artichoke</Select.Item>
            <Select.Item value="spinach">spinach</Select.Item>
          </Select.Group>
          <Select.Group>
            <Select.GroupLabel>Fruits</Select.GroupLabel>
            <Select.Item value="apple">apple</Select.Item>
            <Select.Item value="plum">plum</Select.Item>
          </Select.Group>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-default-array'}
  <Select.Root multiple defaultValue={['a', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-serialize-form'}
  <Select.Root multiple name="select" value={['a', 'c']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-serialize-empty'}
  <Select.Root multiple name="select">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-required-filled'}
  <Select.Root multiple required name="select" value={['a']}>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-required-empty'}
  <Select.Root multiple required name="select" value={[]}>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'multi-no-close'}
  <Select.Root multiple>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'single-close'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'eq-comparator'}
  <Select.Root
    value={{ id: 2, name: 'Bob' }}
    itemToStringLabel={(item) => item.name}
    itemToStringValue={(item) => String(item.id)}
    isItemEqualToValue={(item, value) => item.id === value.id}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each users as user (user.id)}
            <Select.Item value={user}>{user.name}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'eq-initial-open'}
  <Select.Root
    defaultOpen
    value={{ id: 2, name: 'Bob' }}
    itemToStringLabel={(item) => item.name}
    itemToStringValue={(item) => String(item.id)}
    isItemEqualToValue={(item, value) => item.id === value.id}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each users as user (user.id)}
            <Select.Item value={user}>{user.name}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'eq-first-arg-multiple'}
  <Select.Root
    multiple
    defaultOpen
    defaultValue={[{ id: 2, name: 'Bob', source: 'selected' }]}
    itemToStringLabel={(item: { id: number; name: string; source: string }) => item.name}
    itemToStringValue={(item: { id: number; name: string; source: string }) => String(item.id)}
    isItemEqualToValue={(
      item: { id: number; name: string; source: string },
      value: { id: number; name: string; source: string },
    ) => item.id === value.id && item.source === 'item' && value.source === 'selected'}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each usersWithSource as user (user.id)}
            <Select.Item value={user}>{user.name}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'hover-default'}
  <Select.Root defaultOpen>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'hover-disabled'}
  <Select.Root defaultOpen highlightItemOnHover={false}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'groups-nav'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Group>
            <Select.GroupLabel>Fruits</Select.GroupLabel>
            <Select.Item value="apple">apple</Select.Item>
            <Select.Item value="banana">banana</Select.Item>
          </Select.Group>
          <Select.Separator />
          <Select.Group>
            <Select.GroupLabel>Vegetables</Select.GroupLabel>
            <Select.Item value="carrot">carrot</Select.Item>
            <Select.Item value="leek">leek</Select.Item>
          </Select.Group>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'opening-no-carry-arrow-up'}
  <div>
    <button data-testid="clear" onclick={() => (openingVal = null)}>Clear</button>
    <Select.Root bind:value={openingVal}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={false}>
          <Select.Popup>
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
            <Select.Item value="c">c</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'trigger-render-cost'}
  <Select.Root>
    <Select.Trigger>
      {#snippet render(props)}
        <button type="button" {...props}>
          {countRender()}
          <Select.Value />
        </button>
      {/snippet}
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each Array.from({ length: 10 }, (_, index) => String(index)) as idx (idx)}
            <Select.Item value={idx}>{`Item ${idx}`}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
