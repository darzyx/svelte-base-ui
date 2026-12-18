<script lang="ts">
  import { Field } from '../../index.js';

  let {
    scenario,
    first = true,
    second = true,
    labelId,
  }: {
    scenario:
      | 'auto-for'
      | 'non-native-focus'
      | 'control-selection'
      | 'item-disabled'
      | 'custom-id'
      | 'warn-default'
      | 'warn-empty-render'
      | 'warn-native-div'
      | 'warn-non-native-label';
    first?: boolean;
    second?: boolean;
    labelId?: string | undefined;
  } = $props();
</script>

{#if scenario === 'auto-for'}
  <Field.Root data-testid="field">
    <Field.Control />
    <Field.Label data-testid="label">Label</Field.Label>
  </Field.Root>
{:else if scenario === 'non-native-focus'}
  <Field.Root>
    <Field.Control data-testid="control" />
    <Field.Label nativeLabel={false} data-testid="label">
      {#snippet render(props)}
        <div {...props}>Label</div>
      {/snippet}
    </Field.Label>
  </Field.Root>
{:else if scenario === 'control-selection'}
  <Field.Root>
    {#if first}
      <Field.Control id="a" />
    {/if}
    {#if second}
      <Field.Control id="b" />
    {/if}
    <Field.Label data-testid="label">Label</Field.Label>
  </Field.Root>
{:else if scenario === 'item-disabled'}
  <Field.Root>
    <Field.Item disabled>
      <Field.Label data-testid="label">Label</Field.Label>
    </Field.Item>
  </Field.Root>
{:else if scenario === 'custom-id'}
  <Field.Root>
    <Field.Control />
    <Field.Label id={labelId}>Label</Field.Label>
  </Field.Root>
{:else if scenario === 'warn-default'}
  <Field.Root>
    <Field.Control />
    <Field.Label>Label</Field.Label>
  </Field.Root>
{:else if scenario === 'warn-empty-render'}
  <Field.Root>
    <Field.Label>
      {#snippet render(_props)}{/snippet}
    </Field.Label>
  </Field.Root>
{:else if scenario === 'warn-native-div'}
  <Field.Root>
    <Field.Control />
    <Field.Label nativeLabel>
      {#snippet render(props)}
        <div {...props}>Label</div>
      {/snippet}
    </Field.Label>
  </Field.Root>
{:else if scenario === 'warn-non-native-label'}
  <Field.Root>
    <Field.Control />
    <Field.Label nativeLabel={false}>Label</Field.Label>
  </Field.Root>
{/if}
