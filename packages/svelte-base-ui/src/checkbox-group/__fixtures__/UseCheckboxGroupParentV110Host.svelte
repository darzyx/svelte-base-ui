<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { CheckboxGroup, type CheckboxGroupChangeEventDetails } from '../index.js';
  import { Checkbox } from '../../checkbox/index.js';

  const allValues = ['a', 'b', 'c'];
  const nestedValues = ['n1', 'n2'];

  export type ParentV110Scenario =
    | 'mixed-original-order'
    | 'disabled-after-click'
    | 'enable-after-check-all-empty'
    | 'shrink-list'
    | 'grow-list'
    | 'enable-disabled-checked-after-check-all'
    | 'uncontrolled-cycle'
    | 'child-toggle-after-cycle'
    | 'canceled-child-return-mixed'
    | 'outside-value'
    | 'stored-by-handler'
    | 'retry-same-selection'
    | 'nested-group';

  interface Props {
    scenario: ParentV110Scenario;
    onValueChange?: (value: string[], details: CheckboxGroupChangeEventDetails) => void;
    initialValue?: string[];
    disabledValue?: string;
    outsideValue?: string[];
    otherOutsideValue?: string[];
    disabledValues?: string[];
    keepDisabled?: string;
    sync?: boolean;
    deferred?: boolean;
    isDerived?: boolean;
    exclude?: string;
  }

  let {
    scenario,
    onValueChange,
    initialValue = [],
    disabledValue,
    outsideValue,
    otherOutsideValue,
    disabledValues,
    keepDisabled,
    sync = false,
    deferred = false,
    isDerived = false,
    exclude,
  }: Props = $props();

  let value = $state<string[]>(untrack(() => [...initialValue]));
  let enabled = $state(false);
  let valuesList = $state<string[]>(
    untrack(() => (scenario === 'grow-list' ? ['a', 'b'] : [...allValues])),
  );
  let canceling = $state(false);
  let ignoring = false;
  let indeterminate = $state(false);
  let renderTick = $state(0);
  const deferredQueue: string[][] = [];

  let retrySelection = $state<string[]>(untrack(() => [...initialValue]));
  let retryCalls = 0;

  let outerValue = $state<string[]>([]);
  let nestedValue = $state<string[]>([]);

  const derivedValue = $derived.by(() => {
    void renderTick;
    return isDerived ? [...value] : value;
  });
</script>

{#if scenario === 'mixed-original-order'}
  <CheckboxGroup defaultValue={['c', 'a']} {onValueChange} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'disabled-after-click'}
  <CheckboxGroup {value} onValueChange={(next) => (value = next)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    {#each allValues as v (v)}
      <Checkbox.Root value={v} disabled={v === disabledValue} data-testid={v} />
    {/each}
  </CheckboxGroup>
{:else if scenario === 'enable-after-check-all-empty'}
  <div>
    <button type="button" onclick={() => (enabled = true)}>enable</button>
    <CheckboxGroup {value} onValueChange={(next) => (value = next)} {allValues}>
      <Checkbox.Root parent data-testid="parent" />
      <Checkbox.Root value="a" data-testid="a" />
      <Checkbox.Root value="b" data-testid="b" />
      <Checkbox.Root value="c" data-testid="c" disabled={!enabled} />
    </CheckboxGroup>
  </div>
{:else if scenario === 'shrink-list'}
  <div>
    <button type="button" onclick={() => (valuesList = ['a', 'b'])}>shrink</button>
    <CheckboxGroup {value} onValueChange={(next) => (value = next)} allValues={valuesList}>
      <Checkbox.Root parent data-testid="parent" />
      {#each valuesList as v (v)}
        <Checkbox.Root value={v} data-testid={v} />
      {/each}
    </CheckboxGroup>
  </div>
{:else if scenario === 'grow-list'}
  <div>
    <button type="button" onclick={() => (valuesList = [...allValues])}>grow</button>
    <CheckboxGroup {value} onValueChange={(next) => (value = next)} allValues={valuesList}>
      <Checkbox.Root parent data-testid="parent" />
      {#each valuesList as v (v)}
        <Checkbox.Root value={v} data-testid={v} />
      {/each}
    </CheckboxGroup>
  </div>
{:else if scenario === 'enable-disabled-checked-after-check-all'}
  <div>
    <button type="button" onclick={() => (enabled = true)}>enable</button>
    <CheckboxGroup defaultValue={['c']} {allValues}>
      <Checkbox.Root parent data-testid="parent" />
      <Checkbox.Root value="a" data-testid="a" />
      <Checkbox.Root value="b" data-testid="b" />
      <Checkbox.Root value="c" data-testid="c" disabled={!enabled} />
    </CheckboxGroup>
  </div>
{:else if scenario === 'uncontrolled-cycle' || scenario === 'child-toggle-after-cycle'}
  <CheckboxGroup defaultValue={['a']} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="a" />
    <Checkbox.Root value="b" data-testid="b" />
    <Checkbox.Root value="c" data-testid="c" />
  </CheckboxGroup>
{:else if scenario === 'canceled-child-return-mixed'}
  <div>
    <button type="button" onclick={() => (canceling = !canceling)}>toggle canceling</button>
    <CheckboxGroup
      {value}
      onValueChange={(nextValue, eventDetails) => {
        if (canceling) {
          eventDetails.cancel();
        } else {
          value = nextValue;
        }
      }}
      {allValues}
    >
      <Checkbox.Root parent data-testid="parent" />
      <Checkbox.Root value="a" data-testid="a" />
      <Checkbox.Root value="b" data-testid="b" />
      <Checkbox.Root value="c" data-testid="c" />
    </CheckboxGroup>
  </div>
{:else if scenario === 'outside-value'}
  <div>
    <button type="button" onclick={() => (ignoring = !ignoring)}>toggle ignoring</button>
    <button type="button" onclick={() => (value = outsideValue ? [...outsideValue] : [])}>
      set outside
    </button>
    <button type="button" onclick={() => (indeterminate = !indeterminate)}>
      toggle indeterminate
    </button>
    <button
      type="button"
      onclick={() => (value = otherOutsideValue ? [...otherOutsideValue] : [])}
    >
      set other outside
    </button>
    <button type="button" onclick={() => (value = [])}>clear outside</button>
    <button type="button" onclick={() => (canceling = !canceling)}>toggle canceling</button>
    <button type="button" onclick={() => (enabled = true)}>enable all</button>
    <CheckboxGroup
      bind:value={() => value, () => {}}
      onValueChange={(nextValue, eventDetails) => {
        if (canceling) {
          eventDetails.cancel();
        } else if (!ignoring) {
          value = nextValue;
        }
      }}
      {allValues}
    >
      <Checkbox.Root parent {indeterminate} data-testid="parent" />
      {#each allValues as v (v)}
        <Checkbox.Root
          value={v}
          disabled={Boolean(disabledValues?.includes(v) && (!enabled || v === keepDisabled))}
          data-testid={v}
        />
      {/each}
    </CheckboxGroup>
  </div>
{:else if scenario === 'stored-by-handler'}
  <div>
    <button
      type="button"
      onclick={() => {
        const next = deferredQueue.shift();
        if (next !== undefined) {
          value = next;
        }
      }}
    >
      land
    </button>
    <button type="button" onclick={() => (value = ['b'])}>set outside</button>
    <button type="button" onclick={() => (renderTick += 1)}>rerender</button>
    <CheckboxGroup
      bind:value={() => derivedValue, () => {}}
      onValueChange={(nextValue) => {
        if (deferred) {
          deferredQueue.push(nextValue);
        } else if (sync) {
          flushSync(() => {
            value = nextValue;
          });
        } else {
          value = nextValue.filter((v) => v !== exclude);
        }
      }}
      {allValues}
    >
      <Checkbox.Root parent data-testid="parent" />
      <Checkbox.Root value="a" data-testid="a" />
      <Checkbox.Root value="b" data-testid="b" />
      <Checkbox.Root value="c" data-testid="c" />
    </CheckboxGroup>
  </div>
{:else if scenario === 'retry-same-selection'}
  <CheckboxGroup
    bind:value={() => retrySelection, () => {}}
    {allValues}
    onValueChange={(nextValue, details) => {
      onValueChange?.(nextValue, details);
      retryCalls += 1;
      retrySelection = retryCalls === 1 ? [...retrySelection] : nextValue;
    }}
  >
    <Checkbox.Root parent data-testid="parent" />
    {#each allValues as v (v)}
      <Checkbox.Root value={v} data-testid={v} />
    {/each}
  </CheckboxGroup>
{:else if scenario === 'nested-group'}
  <CheckboxGroup
    value={outerValue}
    onValueChange={(next) => {
      if (next.includes('nested')) {
        nestedValue = [...nestedValues];
      } else if (nestedValue.length === nestedValues.length) {
        nestedValue = [];
      }
      outerValue = next;
    }}
    allValues={['x', 'nested', 'y']}
  >
    <Checkbox.Root
      parent
      indeterminate={nestedValue.length > 0 && nestedValue.length !== nestedValues.length}
      data-testid="outer-parent"
    />
    <Checkbox.Root value="x" data-testid="x" />
    <Checkbox.Root value="y" data-testid="y" />
    <CheckboxGroup
      value={nestedValue}
      onValueChange={(next) => {
        if (next.length === nestedValues.length) {
          outerValue = Array.from(new Set([...outerValue, 'nested']));
        } else {
          outerValue = outerValue.filter((v) => v !== 'nested');
        }
        nestedValue = next;
      }}
      allValues={nestedValues}
    >
      <Checkbox.Root parent data-testid="nested-parent" />
      <Checkbox.Root value="n1" data-testid="n1" />
      <Checkbox.Root value="n2" data-testid="n2" />
    </CheckboxGroup>
  </CheckboxGroup>
{/if}
