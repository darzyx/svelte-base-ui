<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import { assertSelectFilterPart } from '../filter/SelectFilterState.svelte.js';
  import type { SelectEmptyProps, SelectEmptyState } from '../types.js';

  const LIVE_REGION_MARKER = '\u2060';
  const LIVE_REGION_RESET_DELAY = 200;

  function findLastTextNode(root: HTMLElement): Text | null {
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let lastTextNode: Text | null = null;
    while (walker.nextNode()) {
      const textNode = walker.currentNode as Text;
      if (textNode.nodeValue !== '') {
        lastTextNode = textNode;
      }
    }
    return lastTextNode;
  }

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectEmptyProps = $props();

  const store = useSelectRootContext(true);
  const runtime = assertSelectFilterPart('Empty', store);

  // Items mounting in the same flush register before this effect settles; keep Empty out of SSR
  // markup and prevent a flash on initial open.
  let ready = $state(false);
  $effect(() => {
    ready = true;
  });

  const visible = $derived(ready && runtime.isEmpty);
  const componentState: SelectEmptyState = {};

  const liveRegionTimeout = Timeout.create();
  const liveRegionAttachment: Attachment<HTMLElement> = (node) => {
    $effect(() => {
      if (!visible || platform.os.ios) {
        return undefined;
      }
      const textNode = findLastTextNode(node);
      if (textNode == null) {
        return undefined;
      }
      const originalValue = textNode.data;
      const markedValue = `${originalValue}${LIVE_REGION_MARKER}`;
      textNode.nodeValue = markedValue;
      liveRegionTimeout.start(LIVE_REGION_RESET_DELAY, () => {
        if (textNode.nodeValue === markedValue) {
          textNode.nodeValue = originalValue;
        }
      });
      return () => {
        liveRegionTimeout.clear();
        if (textNode.nodeValue === markedValue) {
          textNode.nodeValue = originalValue;
        }
      };
    });
  };

  const renderProps = $derived([
    {
      role: 'status' as const,
      'aria-live': 'polite' as const,
      'aria-atomic': 'true' as const,
    },
    restProps,
  ]);
</script>

{#if visible}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={liveRegionAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
