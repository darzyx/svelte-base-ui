<script lang="ts">
  import { createCompositeRoot } from '../../../internals/composite/index.js';
  import { Combobox } from '../../index.js';
  import CompositeComboboxItem from './CompositeComboboxItem.svelte';

  let rootEl = $state.raw<HTMLDivElement | null>(null);
  const root = createCompositeRoot({
    orientation: () => 'horizontal',
    getRootElement: () => rootEl,
  });
  const rootProps: Record<string, any> = $derived(root.props);
</script>

<div bind:this={rootEl} {...rootProps}>
  <CompositeComboboxItem tag="button" label="Item 1" />
  <CompositeComboboxItem tag="button" label="Item 2" />
  <Combobox.Root>
    <Combobox.Input>
      {#snippet render(props)}
        <CompositeComboboxItem tag="input" externalProps={props} />
      {/snippet}
    </Combobox.Input>
  </Combobox.Root>
</div>
