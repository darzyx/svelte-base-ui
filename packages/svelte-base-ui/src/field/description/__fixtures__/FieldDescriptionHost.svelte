<script lang="ts">
  import { Field } from '../../index.js';

  let {
    scenario,
    descriptionId,
  }: {
    scenario:
      | 'auto-describedby'
      | 'preserve-describedby'
      | 'empty-id'
      | 'custom-id'
      | 'item-disabled';
    descriptionId?: string | undefined;
  } = $props();
</script>

{#if scenario === 'auto-describedby'}
  <Field.Root>
    <Field.Control />
    <Field.Description>Message</Field.Description>
  </Field.Root>
{:else if scenario === 'preserve-describedby'}
  <Field.Root>
    <Field.Control aria-describedby="external-description" />
    <Field.Description>Message</Field.Description>
  </Field.Root>
{:else if scenario === 'empty-id'}
  <Field.Root>
    <Field.Control aria-describedby="external-description" />
    <Field.Description id="">Message</Field.Description>
  </Field.Root>
{:else if scenario === 'custom-id'}
  <Field.Root>
    <Field.Control />
    <Field.Description id={descriptionId}>Message</Field.Description>
  </Field.Root>
{:else if scenario === 'item-disabled'}
  <Field.Root>
    <Field.Item disabled>
      <Field.Description data-testid="description">Message</Field.Description>
    </Field.Item>
  </Field.Root>
{/if}
