<script lang="ts">
  import { CheckboxGroup } from '../index.js';
  import { Checkbox, type CheckboxRootChangeEventDetails } from '../../checkbox/index.js';
  import type { CheckboxGroupChangeEventDetails } from '../types.js';

  export type ParentScenario =
    | 'control-children'
    | 'mixed-some-checked'
    | 'uncontrolled-no-dup'
    | 'initial-values'
    | 'update-on-child-click'
    | 'aria-controls-list'
    | 'custom-child-id'
    | 'rendered-child-id'
    | 'exposed-child-id-not-input'
    | 'no-object-prototype-read'
    | 'drop-unmounted-child'
    | 'shared-value-ids'
    | 'no-value-child'
    | 'preserve-mixed-initial'
    | 'cancel-parent'
    | 'cancel-child'
    | 'cancel-group-parent-cycle'
    | 'cancel-group-child-snapshot'
    | 'disabled-unchecked'
    | 'disabled-checked';

  export interface UseCheckboxGroupParentHostProps {
    scenario: ParentScenario;
    nativeButton?: boolean;
    showB?: boolean;
    showSecondB?: boolean;
    onParentCheckedChange?: (checked: boolean, details: CheckboxRootChangeEventDetails) => void;
    onChildCheckedChange?: (checked: boolean, details: CheckboxRootChangeEventDetails) => void;
    onValueChange?: (value: string[], details: CheckboxGroupChangeEventDetails) => void;
  }

  let {
    scenario,
    nativeButton = false,
    showB = true,
    showSecondB = true,
    onParentCheckedChange,
    onChildCheckedChange,
    onValueChange,
  }: UseCheckboxGroupParentHostProps = $props();

  const allValues = ['a', 'b', 'c'];
  let valEmpty = $state<string[]>([]);
  let valA = $state<string[]>(['a']);
</script>

{#snippet buttonRender(props: Record<string, any>)}
  <button {...props}></button>
{/snippet}

{#snippet renderedIdButton(props: Record<string, any>)}
  <button {...props} id="rendered"></button>
{/snippet}

{#snippet renderedIdSpan(props: Record<string, any>)}
  <span {...props} id="rendered"></span>
{/snippet}

{#if scenario === 'control-children'}
  <CheckboxGroup value={valEmpty} onValueChange={(v) => (valEmpty = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" onCheckedChange={onParentCheckedChange} />
    <Checkbox.Root value="a" />
    <Checkbox.Root value="b" onCheckedChange={onChildCheckedChange} />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'mixed-some-checked'}
  <CheckboxGroup value={valEmpty} onValueChange={(v) => (valEmpty = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" onCheckedChange={onChildCheckedChange} />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'uncontrolled-no-dup'}
  <CheckboxGroup {allValues} {onValueChange}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" data-testid="checkboxB" />
    <Checkbox.Root value="c" data-testid="checkboxC" />
  </CheckboxGroup>
{:else if scenario === 'initial-values'}
  <CheckboxGroup value={valA} onValueChange={(v) => (valA = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'update-on-child-click'}
  <CheckboxGroup value={valA} onValueChange={(v) => (valA = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'aria-controls-list'}
  <CheckboxGroup value={valEmpty} onValueChange={(v) => (valEmpty = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    {#each allValues as v (v)}
      <Checkbox.Root value={v} data-testid={v} />
    {/each}
  </CheckboxGroup>
{:else if scenario === 'custom-child-id'}
  <CheckboxGroup allValues={['a']}>
    <Checkbox.Root parent data-testid="parent" nativeButton render={buttonRender} />
    <Checkbox.Root id="custom" value="a" data-testid="a" nativeButton render={buttonRender} />
  </CheckboxGroup>
{:else if scenario === 'rendered-child-id'}
  <CheckboxGroup allValues={['a']}>
    <Checkbox.Root
      parent
      data-testid="parent"
      {nativeButton}
      render={nativeButton ? buttonRender : undefined}
    />
    <Checkbox.Root
      value="a"
      {nativeButton}
      render={nativeButton ? renderedIdButton : renderedIdSpan}
    />
  </CheckboxGroup>
{:else if scenario === 'exposed-child-id-not-input'}
  <CheckboxGroup allValues={['a']}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root id="custom" value="a" data-testid="a" />
  </CheckboxGroup>
{:else if scenario === 'no-object-prototype-read'}
  <CheckboxGroup allValues={['a', 'constructor']}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="a" />
  </CheckboxGroup>
{:else if scenario === 'drop-unmounted-child'}
  <CheckboxGroup {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="a" />
    {#if showB}
      <Checkbox.Root value="b" data-testid="b" />
    {/if}
  </CheckboxGroup>
{:else if scenario === 'shared-value-ids'}
  <CheckboxGroup {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="a" />
    <Checkbox.Root value="b" data-testid="b" />
    {#if showSecondB}
      <Checkbox.Root value="b" data-testid="second-b" />
    {/if}
  </CheckboxGroup>
{:else if scenario === 'no-value-child'}
  <CheckboxGroup allValues={['a']}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root id="standalone" data-testid="no-value" />
    <Checkbox.Root value="a" data-testid="checkbox-a" />
  </CheckboxGroup>
{:else if scenario === 'preserve-mixed-initial'}
  <CheckboxGroup value={valEmpty} onValueChange={(v) => (valEmpty = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'cancel-parent'}
  <CheckboxGroup {allValues} {onValueChange}>
    <Checkbox.Root parent data-testid="parent" onCheckedChange={onParentCheckedChange} />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" data-testid="checkboxB" />
    <Checkbox.Root value="c" data-testid="checkboxC" />
  </CheckboxGroup>
{:else if scenario === 'cancel-child'}
  <CheckboxGroup {allValues} {onValueChange}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" onCheckedChange={onChildCheckedChange} />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'cancel-group-parent-cycle'}
  <CheckboxGroup value={['a']} {allValues} {onValueChange}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'cancel-group-child-snapshot'}
  <CheckboxGroup value={allValues} {allValues} {onValueChange}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'disabled-unchecked'}
  <CheckboxGroup value={valEmpty} onValueChange={(v) => (valEmpty = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" disabled data-testid="checkboxA" />
    <Checkbox.Root value="b" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{:else if scenario === 'disabled-checked'}
  <CheckboxGroup value={valA} onValueChange={(v) => (valA = v)} {allValues}>
    <Checkbox.Root parent data-testid="parent" />
    <Checkbox.Root value="a" data-testid="checkboxA" disabled />
    <Checkbox.Root value="b" data-testid="checkboxB" />
    <Checkbox.Root value="c" />
  </CheckboxGroup>
{/if}
