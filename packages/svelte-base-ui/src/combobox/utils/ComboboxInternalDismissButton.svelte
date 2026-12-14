<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';

  interface Props {
    position: 'start' | 'end';
  }

  let { position }: Props = $props();

  const store = useComboboxRootContext();
  const button = createButton({
    native: () => false,
  });

  function handleDismiss(event: MouseEvent | KeyboardEvent): void {
    store.setOpen(
      false,
      createChangeEventDetails(REASONS.closePress, event, event.currentTarget as HTMLElement),
    );
  }

  const dismissStyle = serializeStyle(visuallyHiddenInput);

  const dismissAttachment: Attachment<HTMLSpanElement> = (node) => {
    untrack(() => {
      if (position === 'start') {
        store.setStartDismissElement(node);
      } else {
        store.setEndDismissElement(node);
      }
    });
    return () => {
      untrack(() => {
        if (position === 'start' && store.startDismissElement === node) {
          store.setStartDismissElement(null);
        } else if (position === 'end' && store.endDismissElement === node) {
          store.setEndDismissElement(null);
        }
      });
    };
  };

  const buttonProps = $derived.by(() => {
    const props = {
      ...button.getButtonProps({
        onclick: handleDismiss,
      }),
    };
    delete props.tabindex;
    return props;
  });
</script>

<span
  {@attach dismissAttachment}
  {...buttonProps}
  aria-label="Dismiss"
  style={dismissStyle}
></span>
