<script lang="ts">
  import { Field } from '../../index.js';
  import { Form } from '../../../form/index.js';
  import type { BaseUIEvent } from '../../../types/index.js';

  let {
    scenario,
    validate,
    onValueChange,
    onSubmit,
    onRenderCount,
    defaultValueProp,
    firstMounted = true,
    firstDisabled = false,
    rootDisabled = false,
  }: {
    scenario:
      | 'uncontrolled-render-count'
      | 'validate-once-uncontrolled'
      | 'validate-once-controlled'
      | 'numeric-controlled-dirty'
      | 'programmatic-controlled'
      | 'blur-normalize'
      | 'blur-reset-initial'
      | 'prefilled-mount'
      | 'empty-controlled-mount'
      | 'controlled-remount-empty'
      | 'uncontrolled-remount-empty'
      | 'changing-default-value'
      | 'custom-element-controlled'
      | 'canceled-change'
      | 'prevented-change'
      | 'enter-implicit-submit'
      | 'enter-no-implicit-submit'
      | 'enter-disabled-submit'
      | 'enter-latest-value'
      | 'enter-outside-form'
      | 'prefilled-cleared-required'
      | 'focused-controls'
      | 'focused-root-disabled'
      | 'ssr-autofocus'
      | 'swap-control-id';
    validate?: (value: unknown) => any;
    onValueChange?: (value: string, details: any) => void;
    onSubmit?: (event: BaseUIEvent<SubmitEvent>) => void;
    onRenderCount?: () => void;
    defaultValueProp?: string;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    rootDisabled?: boolean;
  } = $props();

  let strVal = $state('');
  let numVal = $state(5);
  let emptyRemount = $state(false);
  let enterVal = $state('a');
  let controlKey = $state('a');

  function countRender(): string {
    onRenderCount?.();
    return '';
  }
</script>

{#if scenario === 'uncontrolled-render-count'}
  <Field.Root>
    <Field.Control data-testid="control">
      {#snippet render(props)}
        {countRender()}<input {...props} />
      {/snippet}
    </Field.Control>
  </Field.Root>
{:else if scenario === 'validate-once-uncontrolled'}
  <Field.Root validationMode="onChange" {validate}>
    <Field.Control />
  </Field.Root>
{:else if scenario === 'validate-once-controlled'}
  <Field.Root validationMode="onChange" {validate}>
    <Field.Control value={strVal} onValueChange={(v) => (strVal = v)} />
  </Field.Root>
{:else if scenario === 'numeric-controlled-dirty'}
  <Field.Root data-testid="root">
    <Field.Control value={numVal} onValueChange={(v) => (numVal = Number(v))} />
  </Field.Root>
{:else if scenario === 'programmatic-controlled'}
  <Field.Root data-testid="root" validationMode="onChange" {validate}>
    <Field.Control value={strVal} onValueChange={(v) => (strVal = v)} />
    <button type="button" onclick={() => (strVal = 'external')}>set</button>
  </Field.Root>
{:else if scenario === 'blur-normalize'}
  <Field.Root validationMode="onBlur" {validate}>
    <Field.Control
      value={strVal}
      onValueChange={(v) => (strVal = v)}
      onblur={() => (strVal = strVal.trim())}
    />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'blur-reset-initial'}
  <Field.Root validationMode="onBlur">
    <Field.Control
      required
      value={strVal}
      onValueChange={(v) => (strVal = v)}
      onblur={() => (strVal = '')}
    />
    <Field.Error match="valueMissing">Required</Field.Error>
  </Field.Root>
{:else if scenario === 'prefilled-mount'}
  <Field.Root data-testid="root">
    <Field.Control defaultValue="foo" />
  </Field.Root>
{:else if scenario === 'empty-controlled-mount'}
  <Field.Root data-testid="root">
    <Field.Control value="" onValueChange={() => {}} />
  </Field.Root>
{:else if scenario === 'controlled-remount-empty'}
  <Field.Root data-testid="root">
    {#key emptyRemount}
      <Field.Control value={emptyRemount ? '' : 'value'} onValueChange={() => {}} />
    {/key}
    <button type="button" onclick={() => (emptyRemount = true)}>clear</button>
  </Field.Root>
{:else if scenario === 'uncontrolled-remount-empty'}
  <Field.Root data-testid="root">
    {#key emptyRemount}
      <Field.Control defaultValue={emptyRemount ? '' : 'value'} />
    {/key}
    <button type="button" onclick={() => (emptyRemount = true)}>clear</button>
  </Field.Root>
{:else if scenario === 'changing-default-value'}
  <Field.Root data-testid="root">
    <Field.Control defaultValue={defaultValueProp} />
  </Field.Root>
{:else if scenario === 'custom-element-controlled'}
  <Field.Root data-testid="root">
    <Field.Control value="value" onValueChange={() => {}}>
      {#snippet render(props)}
        <div {...props}></div>
      {/snippet}
    </Field.Control>
  </Field.Root>
{:else if scenario === 'canceled-change'}
  <Field.Root validationMode="onChange" {validate}>
    <Field.Control onValueChange={(_value, details) => details.cancel()} />
  </Field.Root>
{:else if scenario === 'prevented-change'}
  <Form errors={{ message: 'Server error' }}>
    <Field.Root name="message" validationMode="onChange" {validate}>
      <Field.Control {onValueChange} />
      <Field.Error />
    </Field.Root>
  </Form>
{:else if scenario === 'enter-implicit-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root {validate}>
      <Field.Control defaultValue="a" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'enter-no-implicit-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root {validate}>
      <Field.Control defaultValue="a" />
    </Field.Root>
    <input />
  </Form>
{:else if scenario === 'enter-disabled-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root {validate}>
      <Field.Control defaultValue="a" />
    </Field.Root>
    <button type="submit" disabled>submit</button>
  </Form>
{:else if scenario === 'enter-latest-value'}
  <Form onkeydown={() => (enterVal = '')}>
    <Field.Root {validate}>
      <Field.Control value={enterVal} onValueChange={(v) => (enterVal = v)} />
    </Field.Root>
    <input />
  </Form>
{:else if scenario === 'enter-outside-form'}
  <Field.Root {validate}>
    <Field.Control defaultValue="a" />
  </Field.Root>
{:else if scenario === 'prefilled-cleared-required'}
  <Field.Root validationMode="onChange">
    <Field.Control data-testid="control" defaultValue="value" required />
    <Field.Error match="valueMissing">Required</Field.Error>
  </Field.Root>
{:else if scenario === 'focused-controls'}
  <Field.Root data-testid="root">
    <Field.Label data-testid="label">Name</Field.Label>
    {#if firstMounted}
      <Field.Control data-testid="first" disabled={firstDisabled} />
    {/if}
  </Field.Root>
  <button type="button" data-testid="outside">outside</button>
{:else if scenario === 'focused-root-disabled'}
  <Field.Root data-testid="root" disabled={rootDisabled}>
    <Field.Control data-testid="control" />
  </Field.Root>
{:else if scenario === 'ssr-autofocus'}
  <Field.Root data-testid="root">
    <Field.Label data-testid="label">Name</Field.Label>
    <Field.Control autofocus />
  </Field.Root>
{:else if scenario === 'swap-control-id'}
  <Field.Root>
    <Field.Label data-testid="label">Label</Field.Label>
    {#key controlKey}
      <Field.Control id={controlKey} />
    {/key}
  </Field.Root>
  <button type="button" onclick={() => (controlKey = 'b')}>swap</button>
{/if}
