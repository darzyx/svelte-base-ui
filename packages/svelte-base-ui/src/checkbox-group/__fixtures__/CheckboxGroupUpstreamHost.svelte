<script lang="ts">
  import { untrack } from 'svelte';
  import { CheckboxGroup, type CheckboxGroupChangeEventDetails } from '../index.js';
  import { Checkbox } from '../../checkbox/index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';

  export type CheckboxGroupScenario =
    | 'controlled-value'
    | 'empty-string-item'
    | 'controlled-becomes-undefined'
    | 'on-value-change'
    | 'omitted-default-value'
    | 'cancel-on-value-change'
    | 'null-default-value'
    | 'default-value-initial'
    | 'isolated-defaults'
    | 'disabled-true'
    | 'disabled-false'
    | 'disabled-precedence'
    | 'field-dirty'
    | 'field-dirty-parent-return'
    | 'field-filled-unrendered'
    | 'field-multiple-required'
    | 'field-disabled-required'
    | 'field-unmount-checked-required'
    | 'field-onchange-required'
    | 'field-onblur-required'
    | 'field-no-stale-custom-error'
    | 'field-clear-disabled-custom-validity'
    | 'field-validation-on-submit'
    | 'field-validation-on-change'
    | 'field-validate-parent-toggle'
    | 'field-revalidate-external'
    | 'field-validation-on-blur'
    | 'shared-field-root-group'
    | 'shared-field-root-no-all-values'
    | 'shared-field-root-accessible-names'
    | 'ssr-grouped-label-assoc'
    | 'ssr-parent-aria-controls'
    | 'field-label-implicit'
    | 'field-label-explicit'
    | 'field-description'
    | 'form-values-disabled-projection'
    | 'form-values-unmounted-remount'
    | 'form-values-no-value-prop'
    | 'form-values-duplicate-trim'
    | 'form-values-external-form'
    | 'form-values-portaled-checkbox'
    | 'form-values-portaled-group'
    | 'form-values-portaled-with-form'
    | 'form-values-fieldset-disabled'
    | 'browser-form-submission'
    | 'browser-form-validate-group'
    | 'browser-form-focus-first-error'
    | 'browser-form-focus-later-invalid'
    | 'browser-form-ignore-external-required'
    | 'browser-form-owner-change'
    | 'browser-form-portaled-required'
    | 'browser-form-portaled-other-form'
    | 'browser-form-skip-fieldset-disabled'
    | 'browser-form-unmount-first-on-error'
    | 'browser-form-unblock-all-unmounted'
    | 'browser-form-custom-validate-all-unmounted'
    | 'browser-form-clear-error-inputless'
    | 'browser-form-no-onchange-after-unmount'
    | 'browser-form-mode-inputless-controlled'
    | 'browser-form-onchange-inputless'
    | 'browser-form-imperative-validate'
    | 'browser-form-skip-disabled-representative'
    | 'browser-form-focus-first-child-not-parent'
    | 'browser-form-focus-later-field-inputless'
    | 'browser-form-focus-later-field-all-disabled'
    | 'browser-form-exclude-parent'
    | 'browser-form-error-aria-describedby';

  export interface CheckboxGroupUpstreamHostProps {
    scenario: CheckboxGroupScenario;
    nativeButton?: boolean;
    parent?: boolean;
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    portalTarget?: HTMLElement | null;
    onValueChange?: (value: string[], details: CheckboxGroupChangeEventDetails) => void;
    onCheckedChange?: () => void;
    onFormSubmit?: (values: Record<string, any>) => void;
    onSubmit?: (event: SubmitEvent) => void;
    validate?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
    validateOther?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
  }

  let {
    scenario,
    nativeButton = false,
    parent = false,
    validationMode = 'onSubmit',
    portalTarget = null,
    onValueChange,
    onCheckedChange,
    onFormSubmit,
    onSubmit,
    validate,
    validateOther,
  }: CheckboxGroupUpstreamHostProps = $props();

  let controlledVal = $state<string[]>(['red']);
  let emptyItemVal = $state<string[]>(['']);
  let maybeUndefVal = $state<string[] | undefined>(['red']);
  let trackedVal = $state<string[]>([]);
  let showHttps = $state(true);
  let itemDisabled = $state(false);
  let disableVal = $state<string[]>([]);
  let externalSelected = $state<string[]>([]);
  let projectionDisabled = $state(true);
  let mountedBanana = $state(true);
  let trimmed = $state(false);
  let trimFormRef = $state<HTMLFormElement | null | undefined>(null);
  let errorsState = $state<Record<string, string | string[]>>({});
  let externalOwner = $state(false);
  let showFirst = $state(true);
  let mountedOne = $state(true);
  let inputlessVal = $state<string[]>([]);
  let firstDisabled = $state(false);
  let excludeParentVal = $state<string[]>(['fuji-apple', 'gala-apple']);
  let fieldInstance = $state<{ validate: () => void } | undefined>(undefined);

  $effect(() => {
    if (untrack(() => scenario === 'form-values-duplicate-trim') && trimmed) {
      trimFormRef?.requestSubmit();
    }
  });

  function portalTo(target: HTMLElement | null) {
    return (node: HTMLElement) => {
      if (!target) {
        return;
      }
      target.appendChild(node);
      return () => {
        node.remove();
      };
    };
  }
</script>

{#snippet buttonRender(props: Record<string, any>)}
  <button {...props}></button>
{/snippet}

{#if scenario === 'controlled-value'}
  <CheckboxGroup value={controlledVal} onValueChange={(v) => (controlledVal = v)}>
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'empty-string-item'}
  <CheckboxGroup value={emptyItemVal} onValueChange={(v) => (emptyItemVal = v)}>
    <Checkbox.Root value="" data-testid="empty" />
    <Checkbox.Root value="other" data-testid="other" />
  </CheckboxGroup>
{:else if scenario === 'controlled-becomes-undefined'}
  <CheckboxGroup value={maybeUndefVal}>
    <Checkbox.Root value="red" data-testid="red" />
  </CheckboxGroup>
  <button type="button" onclick={() => (maybeUndefVal = undefined)}>Clear</button>
{:else if scenario === 'on-value-change'}
  <CheckboxGroup
    value={trackedVal}
    onValueChange={(nextValue, details) => {
      trackedVal = nextValue;
      onValueChange?.(nextValue, details);
    }}
  >
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'omitted-default-value'}
  <CheckboxGroup {onValueChange}>
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'cancel-on-value-change'}
  <CheckboxGroup {onValueChange}>
    <Checkbox.Root value="red" data-testid="red" />
    <Checkbox.Root value="green" data-testid="green" />
  </CheckboxGroup>
{:else if scenario === 'null-default-value'}
  <CheckboxGroup defaultValue={null as unknown as string[]} />
{:else if scenario === 'default-value-initial'}
  <CheckboxGroup defaultValue={['red']}>
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'isolated-defaults'}
  <CheckboxGroup allValues={['a-1', 'a-2']}>
    <Checkbox.Root parent data-testid="a-parent" />
    <Checkbox.Root value="a-1" data-testid="a-1" />
    <Checkbox.Root value="a-2" data-testid="a-2" />
  </CheckboxGroup>
  <CheckboxGroup allValues={['b-1', 'b-2']}>
    <Checkbox.Root parent data-testid="b-parent" />
    <Checkbox.Root value="b-1" data-testid="b-1" />
    <Checkbox.Root value="b-2" data-testid="b-2" />
  </CheckboxGroup>
{:else if scenario === 'disabled-true'}
  <CheckboxGroup disabled>
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'disabled-false'}
  <CheckboxGroup disabled={false}>
    <Checkbox.Root name="red" data-testid="red" />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'disabled-precedence'}
  <CheckboxGroup disabled>
    <Checkbox.Root name="red" data-testid="red" disabled={false} />
    <Checkbox.Root name="green" data-testid="green" />
    <Checkbox.Root name="blue" data-testid="blue" />
  </CheckboxGroup>
{:else if scenario === 'field-dirty'}
  <Field.Root name="fruits">
    <CheckboxGroup defaultValue={['apple']}>
      <Field.Item>
        <Checkbox.Root value="apple" data-testid="apple" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="banana" data-testid="banana" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-dirty-parent-return'}
  <Field.Root name="fruits">
    <CheckboxGroup defaultValue={['banana', 'apple']} allValues={['apple', 'banana', 'cherry']}>
      <Checkbox.Root parent data-testid="parent" />
      <Field.Item>
        <Checkbox.Root value="apple" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="banana" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="cherry" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-filled-unrendered'}
  <Field.Root name="fruits">
    <CheckboxGroup defaultValue={['cherry']}>
      <Field.Item>
        <Checkbox.Root value="apple" data-testid="apple" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-multiple-required'}
  <Form onsubmit={(event) => event.preventDefault()}>
    <Field.Root name="protocols">
      <CheckboxGroup defaultValue={[]}>
        <Field.Item>
          <Checkbox.Root value="http" data-testid="checkbox" required />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="https" data-testid="checkbox" required />
        </Field.Item>
      </CheckboxGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-disabled-required'}
  <Form onsubmit={(event) => event.preventDefault()}>
    <Field.Root name="protocols">
      <CheckboxGroup defaultValue={[]}>
        <Field.Item>
          <Checkbox.Root value="https" data-testid="cb-enabled" required />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="http" data-testid="cb-disabled" required disabled />
        </Field.Item>
      </CheckboxGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-unmount-checked-required'}
  <Form onsubmit={(event) => event.preventDefault()}>
    <Field.Root name="protocols">
      <CheckboxGroup defaultValue={[]}>
        <Field.Item>
          <Checkbox.Root value="http" data-testid="checkbox-http" required />
        </Field.Item>
        {#if showHttps}
          <Field.Item>
            <Checkbox.Root value="https" data-testid="checkbox-https" required />
          </Field.Item>
        {/if}
      </CheckboxGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="button" onclick={() => (showHttps = false)}>remove</button>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-onchange-required'}
  <Field.Root name="protocols" validationMode="onChange">
    <CheckboxGroup defaultValue={[]}>
      <Field.Item>
        <Checkbox.Root value="http" data-testid="cb-http" required />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="https" data-testid="cb-https" required />
      </Field.Item>
    </CheckboxGroup>
    <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
  </Field.Root>
{:else if scenario === 'field-onblur-required'}
  <Field.Root name="protocols" validationMode="onBlur">
    <CheckboxGroup defaultValue={[]}>
      <Field.Item>
        <Checkbox.Root value="http" data-testid="cb-http" required />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="https" data-testid="cb-https" required />
      </Field.Item>
    </CheckboxGroup>
    <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
  </Field.Root>
{:else if scenario === 'field-no-stale-custom-error'}
  <Field.Root name="protocols" validationMode="onChange" {validate}>
    <CheckboxGroup defaultValue={[]}>
      <Field.Item>
        <Checkbox.Root value="http" data-testid="cb-http" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="https" data-testid="cb-https" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-clear-disabled-custom-validity'}
  <Field.Root
    name="protocols"
    validationMode="onChange"
    validate={(nextValue) => ((nextValue as string[]).length < 2 ? 'pick two' : null)}
  >
    <CheckboxGroup value={disableVal} onValueChange={(v) => (disableVal = v)}>
      <Field.Item>
        <Checkbox.Root value="http" data-testid="cb-http" disabled={itemDisabled} />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="https" data-testid="cb-https" />
      </Field.Item>
    </CheckboxGroup>
    <button type="button" onclick={() => (itemDisabled = true)}>disable</button>
  </Field.Root>
{:else if scenario === 'field-validation-on-submit'}
  <Form>
    <Field.Root {validate} name="test">
      <CheckboxGroup defaultValue={[]}>
        <Field.Item>
          <Checkbox.Root value="one" data-testid="checkbox" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="two" data-testid="checkbox" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="three" data-testid="checkbox" />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validation-on-change'}
  <Field.Root validationMode="onChange" {validate} name="apple">
    <CheckboxGroup defaultValue={['one']}>
      <Field.Item>
        <Checkbox.Root value="one" data-testid="checkbox" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="two" data-testid="checkbox" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="three" data-testid="checkbox" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-validate-parent-toggle'}
  <Field.Root validationMode="onChange" {validate} name="fruits">
    <CheckboxGroup allValues={['apple', 'orange']}>
      <Checkbox.Root parent data-testid="parent" />
      <Checkbox.Root value="apple" />
      <Checkbox.Root value="orange" />
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-revalidate-external'}
  <Field.Root validationMode="onChange" {validate} name="apple">
    <CheckboxGroup value={externalSelected}>
      <Field.Item>
        <Checkbox.Root value="one" data-testid="checkbox" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="two" data-testid="checkbox" />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
  <button type="button" onclick={() => (externalSelected = ['one'])}>Select externally</button>
{:else if scenario === 'field-validation-on-blur'}
  <Field.Root validationMode="onBlur" {validate} name="apple">
    <CheckboxGroup defaultValue={['one']}>
      <Field.Item>
        <Checkbox.Root value="one" data-testid="checkbox" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="two" data-testid="checkbox" />
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="three" data-testid="checkbox" />
      </Field.Item>
    </CheckboxGroup>
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'shared-field-root-group'}
  <Field.Root name="apples">
    <Field.Label>Apples</Field.Label>
    <CheckboxGroup allValues={['fuji', 'gala']}>
      <Checkbox.Root
        parent
        data-testid="parent"
        {nativeButton}
        render={nativeButton ? buttonRender : undefined}
      />
      <Checkbox.Root
        value="fuji"
        data-testid="fuji"
        {nativeButton}
        render={nativeButton ? buttonRender : undefined}
      />
      <Checkbox.Root
        value="gala"
        data-testid="gala"
        {nativeButton}
        render={nativeButton ? buttonRender : undefined}
      />
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'shared-field-root-no-all-values'}
  <Field.Root name="apples">
    <Field.Label>Apples</Field.Label>
    <CheckboxGroup>
      <Checkbox.Root value="fuji" {nativeButton} render={nativeButton ? buttonRender : undefined} />
      <Checkbox.Root value="gala" {nativeButton} render={nativeButton ? buttonRender : undefined} />
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'shared-field-root-accessible-names'}
  <Field.Root name="apples">
    <CheckboxGroup allValues={['fuji', 'gala']}>
      <label>
        <Checkbox.Root parent data-testid="parent" />
        All
      </label>
      <label>
        <Checkbox.Root value="fuji" data-testid="fuji" />
        Fuji
      </label>
      <label>
        <Checkbox.Root value="gala" data-testid="gala" />
        Gala
      </label>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'ssr-grouped-label-assoc'}
  <Field.Root name="apple">
    <CheckboxGroup allValues={['fuji']}>
      <Field.Item>
        <Field.Label data-testid="label">Fuji</Field.Label>
        <Checkbox.Root
          {parent}
          value={parent ? undefined : 'fuji'}
          {nativeButton}
          render={nativeButton ? buttonRender : undefined}
        />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'ssr-parent-aria-controls'}
  <Field.Root name="apple">
    <CheckboxGroup allValues={['fuji']}>
      <Field.Item>
        <Field.Label data-testid="label">All</Field.Label>
        <Checkbox.Root
          parent
          data-testid="parent"
          {nativeButton}
          render={nativeButton ? buttonRender : undefined}
        />
      </Field.Item>
      <Field.Item>
        <Field.Label data-testid="label">Fuji</Field.Label>
        <Checkbox.Root
          value="fuji"
          data-testid="fuji"
          {nativeButton}
          render={nativeButton ? buttonRender : undefined}
        />
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-label-implicit'}
  <Field.Root name="apple">
    <CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
      <Field.Item>
        <Field.Label data-testid="label">
          <Checkbox.Root value="fuji-apple" />
          Fuji
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label data-testid="label">
          <Checkbox.Root value="gala-apple" />
          Gala
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label data-testid="label">
          <Checkbox.Root value="granny-smith-apple" {onCheckedChange} />
          Granny Smith
        </Field.Label>
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-label-explicit'}
  <Field.Root name="apple">
    <CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
      <Field.Item>
        <Checkbox.Root value="fuji-apple" />
        <Field.Label data-testid="label">Fuji</Field.Label>
        <Field.Description data-testid="description">
          A fuji apple is the round, edible fruit of an apple tree
        </Field.Description>
      </Field.Item>
      <Field.Item>
        <Checkbox.Root value="gala-apple" {onCheckedChange} />
        <Field.Label data-testid="label">Gala</Field.Label>
        <Field.Description data-testid="description">
          A gala apple is the round, edible fruit of an apple tree
        </Field.Description>
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root name="apple">
    <CheckboxGroup defaultValue={[]} aria-describedby="external-description">
      <Field.Description data-testid="group-description">Group description</Field.Description>
      <Field.Item>
        <Field.Label>
          <Checkbox.Root value="fuji-apple" aria-describedby="checkbox-description" />
          Fuji
        </Field.Label>
      </Field.Item>
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'form-values-disabled-projection'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="fruits" {validate}>
      <CheckboxGroup defaultValue={['apple', 'banana']}>
        <Checkbox.Root value="apple" />
        <Checkbox.Root value="banana" disabled={projectionDisabled} />
      </CheckboxGroup>
    </Field.Root>
    <Field.Root name="other" validate={validateOther}>
      <Field.Control defaultValue="value" />
    </Field.Root>
    <button type="button" onclick={() => (projectionDisabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-unmounted-remount'}
  <Form {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['apple', 'banana']}>
        <Checkbox.Root value="apple" />
        {#if mountedBanana}
          <Checkbox.Root value="banana" data-testid="banana" />
        {/if}
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (mountedBanana = !mountedBanana)}>Toggle</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-no-value-prop'}
  <Form {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['fruits']}>
        <Checkbox.Root />
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-duplicate-trim'}
  <Form bind:ref={trimFormRef} {onFormSubmit}>
    <Field.Root name="items">
      <CheckboxGroup defaultValue={['one', 'two']}>
        {#if !trimmed}
          <Checkbox.Root value="one" />
        {/if}
        <Checkbox.Root value="two" />
        {#if !trimmed}
          <Checkbox.Root value="two" />
        {/if}
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (trimmed = true)}>Trim</button>
  </Form>
{:else if scenario === 'form-values-external-form'}
  <form id="external-form"></form>
  <Form {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['apple', 'banana']}>
        <Checkbox.Root value="apple" />
        <Checkbox.Root value="banana" form="external-form" />
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-portaled-checkbox'}
  <Form {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['apple']}>
        <div {@attach portalTo(portalTarget)}>
          <Checkbox.Root value="apple" />
        </div>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-portaled-group'}
  <Form {onFormSubmit}>
    <div {@attach portalTo(portalTarget)}>
      <Field.Root name="fruits">
        <CheckboxGroup defaultValue={['apple', 'banana']}>
          <Checkbox.Root value="apple" />
          <Checkbox.Root value="banana" disabled />
        </CheckboxGroup>
      </Field.Root>
    </div>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-portaled-with-form'}
  <Form id="current-form" {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['apple']}>
        <div {@attach portalTo(portalTarget)}>
          <Checkbox.Root value="apple" form="current-form" />
        </div>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-values-fieldset-disabled'}
  <Form {onFormSubmit}>
    <Field.Root name="fruits">
      <CheckboxGroup defaultValue={['apple', 'banana']}>
        <Checkbox.Root value="apple" />
        <fieldset disabled>
          <Checkbox.Root value="banana" />
        </fieldset>
      </CheckboxGroup>
    </Field.Root>
    <Field.Root name="other" {validate}>
      <Field.Control defaultValue="value" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-submission'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="apple">
      <CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
        <Field.Item>
          <Checkbox.Root value="fuji-apple" data-testid="button-1" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="gala-apple" data-testid="button-2" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="granny-smith-apple" data-testid="button-3" />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-validate-group'}
  <Form onsubmit={(event) => event.preventDefault()}>
    <Field.Root name="apple" {validate}>
      <CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
        <Field.Item>
          <Checkbox.Root value="fuji-apple" data-testid="button-1" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="gala-apple" data-testid="button-2" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="granny-smith-apple" data-testid="button-3" />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-first-error'}
  <Form
    errors={errorsState}
    onsubmit={(event) => {
      event.preventDefault();
      errorsState = { group: 'server error' };
    }}
  >
    <Field.Root name="group" data-testid="field">
      <CheckboxGroup defaultValue={['one']}>
        <Field.Item>
          <Checkbox.Root value="one" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="two" />
        </Field.Item>
      </CheckboxGroup>
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-later-invalid'}
  <Form>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={['one']}>
        <Field.Item>
          <Checkbox.Root value="one" data-testid="checkbox" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="two" data-testid="checkbox" required />
        </Field.Item>
      </CheckboxGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-ignore-external-required'}
  <form id="external-form"></form>
  <Form {onFormSubmit}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <Checkbox.Root value="external" form="external-form" required />
        <Checkbox.Root value="current" />
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-owner-change'}
  <form id="external-form"></form>
  <Form {onFormSubmit}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <Checkbox.Root
          value="checkbox"
          form={externalOwner ? 'external-form' : undefined}
          required
        />
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (externalOwner = true)}>Move</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-portaled-required'}
  <Form {onFormSubmit}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <div {@attach portalTo(portalTarget)}>
          <Checkbox.Root
            value="portaled"
            required
            data-testid="portaled"
            style="display: inline-block; width: 20px; height: 20px;"
          />
        </div>
        <Checkbox.Root value="current" />
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-portaled-other-form'}
  <Form {onFormSubmit}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <div {@attach portalTo(portalTarget)}>
          <Checkbox.Root value="external" required />
        </div>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-skip-fieldset-disabled'}
  <Form
    errors={errorsState}
    onsubmit={(event) => {
      event.preventDefault();
      errorsState = { group: 'server error' };
    }}
  >
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <fieldset disabled>
          <Checkbox.Root value="disabled" data-testid="disabled" />
        </fieldset>
        <Checkbox.Root value="enabled" data-testid="enabled" />
      </CheckboxGroup>
      <Field.Error />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-unmount-first-on-error'}
  <Form
    errors={errorsState}
    onsubmit={(event) => {
      event.preventDefault();
      showFirst = false;
      errorsState = { group: 'server error' };
    }}
  >
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        {#if showFirst}
          <Checkbox.Root value="one" data-testid="first" />
        {/if}
        <Checkbox.Root value="two" data-testid="second" />
      </CheckboxGroup>
      <Field.Error />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-unblock-all-unmounted'}
  <Form {onFormSubmit}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        {#if mountedOne}
          <Checkbox.Root value="one" required data-testid="checkbox" />
        {/if}
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (mountedOne = false)}>Remove</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-custom-validate-all-unmounted'}
  <Form {onFormSubmit}>
    <Field.Root name="group" {validate}>
      <CheckboxGroup defaultValue={[]}>
        {#if mountedOne}
          <Checkbox.Root value="one" data-testid="checkbox" />
        {/if}
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (mountedOne = false)}>Remove</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-clear-error-inputless'}
  <Form {onFormSubmit}>
    <Field.Root name="group" {validate}>
      <CheckboxGroup value={inputlessVal}>
        {#if mountedOne}
          <Checkbox.Root value="one" />
        {/if}
      </CheckboxGroup>
      <Field.Error />
    </Field.Root>
    <button type="button" onclick={() => (mountedOne = false)}>Remove</button>
    <button type="button" onclick={() => (inputlessVal = ['one'])}>Select</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-no-onchange-after-unmount'}
  <Form>
    <Field.Root name="group" {validationMode} {validate}>
      <CheckboxGroup value={inputlessVal}>
        {#if mountedOne}
          <Checkbox.Root value="one" />
        {/if}
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (mountedOne = false)}>Remove</button>
    <button type="button" onclick={() => (inputlessVal = ['one'])}>Select</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-mode-inputless-controlled'}
  <Form>
    <Field.Root name="group" {validationMode} {validate}>
      <CheckboxGroup value={inputlessVal} />
    </Field.Root>
    <button type="button" onclick={() => (inputlessVal = ['one'])}>Select one</button>
    <button type="button" onclick={() => (inputlessVal = ['two'])}>Select two</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-onchange-inputless'}
  <Field.Root name="group" validationMode="onChange" {validate}>
    <CheckboxGroup value={inputlessVal} />
    <button type="button" onclick={() => (inputlessVal = ['one'])}>Select</button>
  </Field.Root>
{:else if scenario === 'browser-form-imperative-validate'}
  <Field.Root bind:this={fieldInstance} name="group" {validate}>
    <CheckboxGroup defaultValue={[]} />
    <button type="button" onclick={() => fieldInstance?.validate()}>Validate</button>
  </Field.Root>
{:else if scenario === 'browser-form-skip-disabled-representative'}
  <Form
    errors={errorsState}
    onsubmit={(event) => {
      event.preventDefault();
      errorsState = { group: 'server error' };
    }}
  >
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]}>
        <Checkbox.Root value="one" data-testid="first" disabled={firstDisabled} />
        <Checkbox.Root value="two" data-testid="second" />
      </CheckboxGroup>
      <Field.Error />
    </Field.Root>
    <button type="button" onclick={() => (firstDisabled = true)}>Disable first</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-first-child-not-parent'}
  <Form
    errors={errorsState}
    onsubmit={(event) => {
      event.preventDefault();
      errorsState = { group: 'server error' };
    }}
  >
    <Field.Root name="group">
      <CheckboxGroup defaultValue={[]} allValues={['one', 'two']}>
        <Checkbox.Root parent data-testid="parent" />
        <Checkbox.Root value="one" data-testid="first" />
        <Checkbox.Root value="two" />
      </CheckboxGroup>
      <Field.Error />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-later-field-inputless'}
  <Form>
    <Field.Root name="group" validate={() => 'Invalid group'}>
      <CheckboxGroup value={[]} />
    </Field.Root>
    <Field.Root name="email">
      <Field.Control required data-testid="email" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-later-field-all-disabled'}
  <Form>
    <Field.Root name="group" validate={() => 'Invalid group'}>
      <CheckboxGroup defaultValue={[]}>
        <Checkbox.Root value="one" disabled />
      </CheckboxGroup>
    </Field.Root>
    <Field.Root name="email">
      <Field.Control required data-testid="email" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-exclude-parent'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="apple">
      <CheckboxGroup
        value={excludeParentVal}
        onValueChange={(v) => (excludeParentVal = v)}
        allValues={['fuji-apple', 'gala-apple', 'granny-smith-apple']}
      >
        <Field.Item>
          <Checkbox.Root parent />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="fuji-apple" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="gala-apple" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root
            value="granny-smith-apple"
            style="display: inline-block; width: 20px; height: 20px;"
          />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-error-aria-describedby'}
  <Form errors={{ group: 'error' }}>
    <Field.Root name="group">
      <CheckboxGroup defaultValue={['one']}>
        <Field.Item>
          <Checkbox.Root value="one" />
          <Field.Description>Description</Field.Description>
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="two" />
        </Field.Item>
      </CheckboxGroup>
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{/if}
