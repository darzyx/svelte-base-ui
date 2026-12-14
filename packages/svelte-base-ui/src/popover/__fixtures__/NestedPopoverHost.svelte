<script lang="ts">
  import { Popover } from '../index.js';

  export interface NestedPopoverHostProps {
    allowInnerEscapePropagation?: boolean;
  }

  let { allowInnerEscapePropagation = false }: NestedPopoverHostProps = $props();
</script>

<Popover.Root defaultOpen>
  <Popover.Trigger data-testid="outer-trigger">Outer</Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner data-testid="outer-positioner">
      <Popover.Popup data-testid="outer-popup">
        Outer Content
        <Popover.Root
          defaultOpen
          onOpenChange={(open, details) => {
            if (!open && allowInnerEscapePropagation) {
              details.allowPropagation();
            }
          }}
        >
          <Popover.Trigger data-testid="inner-trigger">Inner</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner data-testid="inner-positioner">
              <Popover.Popup data-testid="inner-popup">Inner Content</Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
