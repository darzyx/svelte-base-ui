<script lang="ts">
  import { Field } from '../../field/index.js';
  import { Combobox } from '../../combobox/index.js';
  import { Select } from '../../select/index.js';
  import { Portal } from '../portal/index.js';
  import { createLabel } from '../labelable-provider/createLabel.svelte.js';

  interface Props {
    mode:
      | 'native-shadow'
      | 'light-control-shadow-label'
      | 'nested-shadow'
      | 'detached'
      | 'composed-nested-button';
    labelContainer?: HTMLElement | null;
    triggerContainer?: HTMLElement | null;
  }

  let { mode, labelContainer = null, triggerContainer = null }: Props = $props();

  const label = createLabel({
    id: () => 'custom-label',
    fallbackControlId: () => 'control',
  });

  function attachShadowTarget(node: HTMLSpanElement) {
    if (!node.shadowRoot) {
      const target = document.createElement('span');
      target.dataset.testid = 'shadow-target';
      node.attachShadow({ mode: 'open' }).appendChild(target);
    }
  }
</script>

{#if mode === 'native-shadow'}
  <Field.Root>
    <Field.Label>Name</Field.Label>
    <Field.Control />
  </Field.Root>
{:else if mode === 'light-control-shadow-label'}
  <Combobox.Root>
    <Portal container={labelContainer}>
      <Combobox.Label>Country</Combobox.Label>
    </Portal>
    <Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
  </Combobox.Root>
{:else if mode === 'nested-shadow'}
  <Combobox.Root>
    <Portal container={labelContainer}>
      <Combobox.Label>Country</Combobox.Label>
    </Portal>
    <Portal container={triggerContainer}>
      <Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
    </Portal>
  </Combobox.Root>
{:else if mode === 'detached'}
  <Field.Root>
    <Field.Label nativeLabel={false}>
      {#snippet render(props)}
        <div {...props}>Country</div>
      {/snippet}
    </Field.Label>
    <Select.Root>
      <Select.Trigger id="country">Choose a country</Select.Trigger>
    </Select.Root>
  </Field.Root>
{:else if mode === 'composed-nested-button'}
  <div {...label.props}>
    Label
    <button type="button">
      Action
      <span {@attach attachShadowTarget}></span>
    </button>
  </div>
  <input id="control" />
{/if}
