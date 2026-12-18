<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { activeElement, contains, getTarget } from '../../floating/index.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { LIST_FUNCTIONAL_STYLES, resolveAriaLabelledBy } from '../utils.js';
  import { useSelectPositionerContext, useSelectRootContext } from '../SelectContext.svelte.js';
  import {
    setSelectFilterGroupContext,
    useSelectFilterRuntimeForStore,
  } from '../filter/SelectFilterState.svelte.js';
  import { createSelectFilterKeyDown, refocusOwner } from '../filter/selectFilterKeyDown.js';
  import type { SelectListProps } from '../types.js';

  const DISABLE_SCROLLBAR_CLASS = 'base-ui-disable-scrollbar';

  let {
    id: idProp,
    'aria-label': ariaLabelProp,
    'aria-labelledby': ariaLabelledByProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectListProps = $props();

  const store = useSelectRootContext();
  const filterRuntime = useSelectFilterRuntimeForStore(store);
  const isFilterable = filterRuntime !== null;
  const positioner = useSelectPositionerContext();
  const labelableCtx = useLabelableContext();

  // The list's groups and items belong to this root's query; prevent leaking into an outer group.
  if (isFilterable) {
    setSelectFilterGroupContext(null);
  }

  let listFocused = $state(false);
  let pointerPress = false;
  let renderedId = $state<string | null | undefined>(undefined);
  let renderHasAriaLabel = $state(false);

  const defaultListId = $derived(`${store.triggerId}-list`);
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, defaultListId));
  const publishedListId = $derived(
    (render ? (renderedId !== undefined ? renderedId : resolvedId) : resolvedId) || undefined,
  );

  $effect.pre(() => {
    if (!filterRuntime) {
      return undefined;
    }
    filterRuntime.setRenderedListId(publishedListId);
    return () => {
      filterRuntime.setRenderedListId(undefined);
    };
  });

  const handleInputKeyDown = isFilterable
    ? createSelectFilterKeyDown({
        store,
        getHasValue: () => filterRuntime.displayedValue !== '',
      })
    : null;

  function onkeydown(event: KeyboardEvent): void {
    if (!filterRuntime) {
      return;
    }
    const owner = filterRuntime.focusOwner;
    const currentTarget = event.currentTarget as HTMLElement;
    const target = getTarget(event) as Element | null;
    if (
      owner == null ||
      activeElement(ownerDocument(owner)) === owner ||
      !contains(currentTarget, target) ||
      event.defaultPrevented
    ) {
      return;
    }

    // Safari VoiceOver focuses the list as its cursor moves onto it, and only reads the options
    // through the focused list's `aria-activedescendant`. Navigate in place there until the
    // highlight steps back out to the input.
    if (target === currentTarget) {
      const { key } = event;
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          store.moveHighlight(key === 'ArrowDown' ? 1 : -1, false, REASONS.keyboard, event);
        } else {
          store.moveHighlight(key === 'Home' ? 'first' : 'last', false, REASONS.keyboard, event);
        }
        if (store.highlightedElement === null) {
          refocusOwner(owner);
        }
        return;
      }
      const activeItem = store.highlightedElement;
      if ((key === 'Enter' || key === ' ') && activeItem) {
        event.preventDefault();
        dispatchClickWithModifiers(activeItem, event);
        return;
      }
    }

    // Hand focus back to the input and route the key as the input would; a typing key's default
    // action follows the moved focus into the input.
    refocusOwner(owner);
    handleInputKeyDown?.(event);
  }

  function onfocus(event: FocusEvent): void {
    if (!filterRuntime) {
      return;
    }
    const currentTarget = event.currentTarget as HTMLElement;
    if (getTarget(event) === currentTarget) {
      listFocused = true;
      const owner = filterRuntime.focusOwner;
      const pressed = pointerPress;
      pointerPress = false;
      if (pressed && owner && event.relatedTarget === owner) {
        refocusOwner(owner);
      }
    }
  }

  function onblur(event: FocusEvent): void {
    if (!filterRuntime) {
      return;
    }
    if (getTarget(event) === event.currentTarget) {
      listFocused = false;
    }
  }

  function onpointermove(): void {
    filterRuntime?.setKeyboardModality(false);
  }

  function onpointerdown(): void {
    if (filterRuntime) {
      filterRuntime.setKeyboardModality(false);
      pointerPress = true;
    }
  }

  function onclick(): void {
    if (filterRuntime) {
      pointerPress = false;
    }
  }

  function onpointercancel(): void {
    if (filterRuntime) {
      pointerPress = false;
    }
  }

  function onscroll(event: Event): void {
    const target = event.currentTarget as HTMLElement;
    if (store.scrollHandler) {
      store.scrollHandler(target);
    }
  }

  const listAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setListElement(node);
      if (render) {
        renderedId = node.getAttribute('id');
        renderHasAriaLabel = ariaLabelProp == null && node.hasAttribute('aria-label');
      }
    });
    let observer: MutationObserver | null = null;
    if (render && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        untrack(() => {
          renderedId = node.getAttribute('id');
          renderHasAriaLabel = ariaLabelProp == null && node.hasAttribute('aria-label');
        });
      });
      observer.observe(node, { attributes: true, attributeFilter: ['id', 'aria-label'] });
    }
    return () => {
      observer?.disconnect();
      untrack(() => {
        renderedId = undefined;
        renderHasAriaLabel = false;
        if (store.listElement === node) {
          store.setListElement(null);
        }
      });
    };
  };

  const ariaLabelledBy = $derived.by(() => {
    if (!isFilterable) {
      return ariaLabelledByProp;
    }
    if (ariaLabelledByProp != null) {
      return ariaLabelledByProp;
    }
    if (ariaLabelProp != null || renderHasAriaLabel) {
      return undefined;
    }
    return resolveAriaLabelledBy(labelableCtx.labelId, store.labelId);
  });

  const scrollbarClass = $derived(
    store.hasScrollArrows && store.openMethod !== 'touch' ? DISABLE_SCROLLBAR_CLASS : undefined,
  );

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      id: resolvedId,
      role: 'listbox' as const,
      tabindex: isFilterable ? -1 : undefined,
      'aria-label': ariaLabelProp,
      'aria-labelledby': ariaLabelledBy,
      'aria-multiselectable': store.multiple ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      'aria-activedescendant': isFilterable && listFocused ? store.highlightedItemId : undefined,
      class: scrollbarClass,
      ...(positioner.alignItemWithTriggerActive ? { style: LIST_FUNCTIONAL_STYLES } : undefined),
      onkeydown: isFilterable ? onkeydown : undefined,
      onfocus: isFilterable ? onfocus : undefined,
      onblur: isFilterable ? onblur : undefined,
      onpointermove: isFilterable ? onpointermove : undefined,
      onpointerdown: isFilterable ? onpointerdown : undefined,
      onclick: isFilterable ? onclick : undefined,
      onpointercancel: isFilterable ? onpointercancel : undefined,
      onscroll,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={listAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
