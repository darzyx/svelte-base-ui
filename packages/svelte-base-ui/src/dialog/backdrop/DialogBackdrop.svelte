<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogBackdropProps, DialogBackdropState } from '../types.js';

  let {
    forceRender = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogBackdropProps = $props();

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

  const componentState = $derived<DialogBackdropState>({
    open: store.open,
    transitionStatus: store.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      inert: inertValue(!store.open),
      style: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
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
