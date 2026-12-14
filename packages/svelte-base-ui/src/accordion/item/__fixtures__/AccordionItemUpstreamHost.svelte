<script lang="ts">
  import { Accordion } from '../../index.js';
  import type { AccordionItemState } from '../../types.js';

  interface Props {
    onState?: (state: AccordionItemState) => void;
  }

  let { onState }: Props = $props();

  function track(state: AccordionItemState): string {
    onState?.({ ...state });
    return '';
  }
</script>

<Accordion.Root>
  <Accordion.Item>
    {#snippet render(props, state)}
      <div {...props}>
        {track(state)}
        <Accordion.Header>
          <Accordion.Trigger>Trigger</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Panel</Accordion.Panel>
      </div>
    {/snippet}
  </Accordion.Item>
</Accordion.Root>
