<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { contains, activeElement } from '../../floating/utils/element.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { useToastProviderContext } from '../ToastContext.svelte.js';
  import type { ToastViewportProps, ToastViewportState } from '../types.js';

  const viewportMapping: StateAttributesMapping<ToastViewportState> = {
    expanded(value) {
      return value ? { 'data-expanded': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastViewportProps = $props();

  const store = useToastProviderContext();
  let viewportEl = $state.raw<HTMLElement | null>(null);

  // F6 shortcut to move focus to the toast viewport
  $effect(() => {
    const el = viewportEl;
    if (!el) return undefined;
    const doc = ownerDocument(el);
    return addEventListener(doc, 'keydown', (event: KeyboardEvent) => {
      if (event.key === 'F6' && store.toasts.length > 0) {
        event.preventDefault();
        const currentActive = activeElement(doc);
        if (currentActive instanceof HTMLElement && !contains(el, currentActive)) {
          store.setPrevFocusElement(currentActive);
        }
        el.focus();
      }
    });
  });

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      viewportEl = node;
      store.setViewport(node);
    });
    return () => {
      untrack(() => {
        if (viewportEl === node) {
          viewportEl = null;
          store.setViewport(null);
        }
      });
    };
  };

  const frontmostHeight = $derived(store.toasts[0]?.height ?? 0);

  const componentState = $derived<ToastViewportState>({
    expanded: store.expanded,
  });

  const renderProps = $derived([
    {
      role: 'region',
      tabindex: -1,
      'aria-label': 'Notifications',
      style: {
        '--toast-frontmost-height': `${frontmostHeight}px`,
      },
      onmouseenter() {
        store.setHovering(true);
      },
      onmouseleave() {
        store.setHovering(false);
      },
      onfocusin() {
        store.setFocused(true);
      },
      onfocusout(event: FocusEvent) {
        if (!contains(viewportEl, event.relatedTarget as Element | null)) {
          store.setFocused(false);
        }
      },
      onkeydown(event: KeyboardEvent) {
        if (event.key === 'Escape' && store.focused) {
          store.prevFocusElement?.focus();
          store.setFocused(false);
        }
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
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
