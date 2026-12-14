<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useToastRootContext } from '../ToastContext.svelte.js';
  import type { ToastContentProps, ToastContentState } from '../types.js';

  const contentMapping: StateAttributesMapping<ToastContentState> = {
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
    behind(value) {
      return value ? { 'data-behind': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastContentProps = $props();

  const root = useToastRootContext();

  const contentAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      root.recalculateHeight();
    });

    if (typeof ResizeObserver !== 'function' || typeof MutationObserver !== 'function') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => root.recalculateHeight(true));
    const mutationObserver = new MutationObserver(() => root.recalculateHeight(true));

    resizeObserver.observe(node);
    mutationObserver.observe(node, { childList: true, subtree: true, characterData: true });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  };

  const componentState = $derived<ToastContentState>({
    expanded: root.expanded,
    behind: root.visibleIndex > 0,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={contentMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={contentAttachment}
  props={[restProps]}
>
  {@render children?.()}
</Render>
