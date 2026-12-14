<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useDialogPortalContext } from '../portal/DialogPortalContext.svelte.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogViewportProps, DialogViewportState } from '../types.js';

  const viewportMapping: StateAttributesMapping<DialogViewportState> = {
    ...popupTransitionStateMapping,
    nestedDialogOpen(value) {
      return value ? { 'data-nested-dialog-open': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogViewportProps = $props();

  const portalContext = useDialogPortalContext();
  const store = useDialogRootContext();

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setViewportElement(node);
    });
    return () => {
      untrack(() => {
        if (store.viewportElement === node) {
          store.setViewportElement(null);
        }
      });
    };
  };

  const componentState = $derived<DialogViewportState>({
    open: store.open,
    nested: store.nested,
    nestedDialogOpen: store.nestedDialogOpen,
    transitionStatus: store.transitionStatus,
  });

  const enabled = $derived(portalContext.keepMounted || store.mounted);

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: {
        pointerEvents: !store.open ? 'none' : undefined,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {enabled}
  {render}
  state={componentState}
  stateAttributesMapping={viewportMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={viewportAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
