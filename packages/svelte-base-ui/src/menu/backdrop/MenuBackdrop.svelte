<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuBackdropProps, MenuBackdropState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuBackdropProps = $props();

  const store = useMenuRootContext();
  const contextMenuCtx = useContextMenuRootContext(true);

  const backdropAttachment: Attachment<HTMLElement> = (node) => {
    if (contextMenuCtx && !store.nested) {
      contextMenuCtx.setBackdropElement(node);
    }
    return () => {
      if (contextMenuCtx && !store.nested && contextMenuCtx.backdropElement === node) {
        contextMenuCtx.setBackdropElement(null);
      }
    };
  };

  const componentState = $derived<MenuBackdropState>({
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
        pointerEvents: store.openChangeReason === REASONS.triggerHover ? 'none' : undefined,
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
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
