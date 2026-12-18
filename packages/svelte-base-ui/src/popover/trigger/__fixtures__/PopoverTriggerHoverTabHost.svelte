<script lang="ts">
  import { Popover } from '../../index.js';

  interface Props {
    tabIndex?: number;
  }

  let { tabIndex }: Props = $props();
</script>

<div>
  <button type="button" data-testid="before">Before</button>
  <Popover.Root>
    <Popover.Trigger openOnHover delay={0} tabindex={tabIndex}>Toggle</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <button type="button">Inside</button>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
  <button type="button" data-testid="after">After</button>
</div>
