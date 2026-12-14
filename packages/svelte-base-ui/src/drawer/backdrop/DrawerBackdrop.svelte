<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import type { DrawerBackdropProps, DrawerBackdropState } from '../types.js';
  import {
    DRAWER_SWIPE_PROGRESS_VAR,
    DRAWER_SWIPE_STRENGTH_VAR,
  } from '../utils/constants.js';

  let {
    forceRender = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerBackdropProps = $props();

  const store = useDialogRootContext();

  const enabled = $derived(forceRender || !store.nested);

  const backdropAttachment: Attachment<HTMLElement> = (node) => {
    const divNode = node as HTMLDivElement;
    untrack(() => {
      store.setBackdropElement(divNode);
    });
    return () => {
      untrack(() => {
        if (store.backdropElement === divNode) {
          store.setBackdropElement(null);
        }
      });
    };
  };

  const componentState = $derived<DrawerBackdropState>({
    open: store.open,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: {
        pointerEvents: !store.open ? 'none' : undefined,
        userSelect: 'none',
        WebkitUserSelect: 'none',
        [DRAWER_SWIPE_PROGRESS_VAR]: '0',
        [DRAWER_SWIPE_STRENGTH_VAR]: '1',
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
  stateAttributesMapping={popupTransitionStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={backdropAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
