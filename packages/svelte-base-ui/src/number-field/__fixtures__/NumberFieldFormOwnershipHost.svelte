<script lang="ts">
  import { NumberField } from '../index.js';

  interface Props {
    scenario: 'override' | 'dynamic' | 'validate-external';
    form?: string | undefined;
    onParentSubmit?: (event: SubmitEvent) => void;
    onExternalSubmit?: (event: SubmitEvent) => void;
    onInputRef?: (el: HTMLInputElement | null | undefined) => void;
  }

  let { scenario, form, onParentSubmit, onExternalSubmit, onInputRef }: Props = $props();

  let hiddenInputRef = $state<HTMLInputElement | null | undefined>(null);

  $effect(() => {
    onInputRef?.(hiddenInputRef);
  });
</script>

{#if scenario === 'override'}
  <form id="root-form"></form>
  <form id="input-form" data-testid="input-form"></form>
  <NumberField.Root form="root-form">
    <NumberField.Input form="input-form" />
  </NumberField.Root>
{:else if scenario === 'dynamic'}
  <form id="first-form" data-testid="first-form"></form>
  <form id="second-form" data-testid="second-form"></form>
  <form data-testid="parent-form">
    <NumberField.Root {form} bind:inputRef={hiddenInputRef}>
      <NumberField.Input />
    </NumberField.Root>
  </form>
{:else if scenario === 'validate-external'}
  <form id="external-form" onsubmit={onExternalSubmit}>
    <button type="submit">Submit external</button>
  </form>
  <form onsubmit={onParentSubmit}>
    <NumberField.Root name="quantity" form="external-form" required>
      <NumberField.Input />
    </NumberField.Root>
    <button type="submit">Submit parent</button>
  </form>
{/if}
