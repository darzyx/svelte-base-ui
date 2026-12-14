<script lang="ts">
  import type { Snippet } from 'svelte';
  import { mergePropsN } from '../../../merge-props/index.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingFocusManager,
    FloatingNode,
    FloatingPortal,
    FloatingRootStore,
    createClick,
    createDismiss,
    createFloating,
    createFloatingNodeId,
    createListNavigation,
    createTypeahead,
    gridNavigation,
    useFloatingParentNodeId,
    useFloatingTree,
    type ListNavigationOrientation,
  } from '../../index.js';
  import {
    getNestedMenuContext,
    setNestedMenuContext,
    sortByDocumentPosition,
  } from './ListNavigationNestedMenuContext.svelte.js';

  interface Props {
    label: string;
    keepMounted?: boolean;
    orientation?: ListNavigationOrientation;
    grid?: boolean;
    children?: Snippet;
  }

  let {
    label,
    keepMounted = false,
    orientation: orientationProp,
    grid = false,
    children,
  }: Props = $props();

  const triggerId = $props.id();
  const nodeId = createFloatingNodeId(`${triggerId}-node`);
  const parentId = useFloatingParentNodeId();
  const tree = useFloatingTree();
  const parent = getNestedMenuContext();
  const isNested = parentId != null;

  const orientation = $derived<ListNavigationOrientation>(
    orientationProp ?? (grid ? 'both' : 'vertical'),
  );

  let isOpen = $state(false);
  let activeIndex = $state<number | null>(null);
  let hasFocusInside = $state(false);
  let triggerNode = $state.raw<HTMLElement | null>(null);

  const elements: Array<HTMLElement | null> = [];
  const labels: Array<string | null> = [];
  const registeredEntries = new Map<HTMLElement, string | null>();
  let nextOrderVersion = 0;
  let itemOrderVersion = $state(0);

  function rebuildItemArrays(): void {
    const sorted = Array.from(registeredEntries.keys()).sort(sortByDocumentPosition);
    elements.length = sorted.length;
    labels.length = sorted.length;
    for (let i = 0; i < sorted.length; i += 1) {
      elements[i] = sorted[i];
      labels[i] = registeredEntries.get(sorted[i]) ?? null;
    }
    nextOrderVersion += 1;
    itemOrderVersion = nextOrderVersion;
  }

  const rootStore = new FloatingRootStore({
    open: () => isOpen,
    floatingId: () => `${triggerId}-floating`,
    nested: isNested,
    onOpenChange(nextOpen, details) {
      if (!details.isCanceled) {
        isOpen = nextOpen;
      }
    },
  });

  createFloating({
    rootContext: rootStore,
    nodeId: () => nodeId,
    placement: () => (isNested ? 'right-start' : 'bottom-start'),
  });

  const click = createClick(rootStore, {
    event: () => 'mousedown',
    toggle: () => !isNested,
    ignoreMouse: () => isNested,
  });

  const dismiss = createDismiss(rootStore, {
    bubbles: () => true,
  });

  const listNavigation = createListNavigation(rootStore, {
    listRef: () => elements,
    activeIndex: () => activeIndex,
    nested: () => isNested,
    onNavigate(index) {
      activeIndex = index;
    },
    orientation: () => orientation,
    grid: () => (grid ? gridNavigation : undefined),
  });

  const typeahead = createTypeahead(rootStore, {
    listRef: () => labels,
    onMatch(index) {
      if (isOpen) {
        activeIndex = index;
      }
    },
    activeIndex: () => activeIndex,
  });

  $effect(() => {
    if (!tree) {
      return undefined;
    }

    function handleTreeClick(): void {
      isOpen = false;
    }

    function onSubMenuOpen(event: { nodeId: string; parentId: string | null }): void {
      if (event.nodeId !== nodeId && event.parentId === parentId) {
        isOpen = false;
      }
    }

    tree.events.on('click', handleTreeClick);
    tree.events.on('menuopen', onSubMenuOpen);

    return () => {
      tree.events.off('click', handleTreeClick);
      tree.events.off('menuopen', onSubMenuOpen);
    };
  });

  $effect(() => {
    if (isOpen && tree) {
      tree.events.emit('menuopen', { parentId, nodeId });
    }
  });

  const refAttachment = (node: HTMLElement) => {
    triggerNode = node;
    rootStore.setReferenceElement(node);
    const unregisterFromParent = parent?.registerItem(node, label);
    return () => {
      unregisterFromParent?.();
      if (triggerNode === node) {
        triggerNode = null;
      }
      if (rootStore.domReferenceElement === node) {
        rootStore.setReferenceElement(null);
      }
    };
  };

  const floatAttachment = (node: HTMLElement) => {
    rootStore.setFloatingElement(node);
    return () => {
      if (rootStore.floatingElement === node) {
        rootStore.setFloatingElement(null);
      }
    };
  };

  const ownItemProps = $derived(
    mergePropsN([
      click().item,
      dismiss().item,
      listNavigation().item,
      typeahead().item,
    ]),
  );

  setNestedMenuContext({
    get activeIndex() {
      return activeIndex;
    },
    get isOpen() {
      return isOpen;
    },
    get itemProps() {
      return ownItemProps;
    },
    get parent() {
      return parent;
    },
    setActiveIndex(index) {
      activeIndex = index;
    },
    setHasFocusInside(value) {
      hasFocusInside = value;
    },
    setIsOpen(value) {
      isOpen = value;
    },
    registerItem(node, itemLabel) {
      registeredEntries.set(node, itemLabel);
      rebuildItemArrays();
      return () => {
        registeredEntries.delete(node);
        rebuildItemArrays();
      };
    },
    getItemIndex(node) {
      void itemOrderVersion;
      return node ? elements.indexOf(node) : -1;
    },
  });

  const parentIndex = $derived(parent ? parent.getItemIndex(triggerNode) : -1);

  const referenceProps = $derived(
    mergePropsN([
      click().reference,
      dismiss().reference,
      listNavigation().reference,
      typeahead().reference,
      parent?.itemProps,
      {
        onfocus() {
          hasFocusInside = false;
          parent?.setHasFocusInside(true);
        },
      },
    ]),
  );

  const floatingProps = $derived(
    mergePropsN([
      { tabindex: -1, [FOCUSABLE_ATTRIBUTE]: '' },
      click().floating,
      dismiss().floating,
      listNavigation().floating,
      typeahead().floating,
    ]),
  );
</script>

<FloatingNode id={nodeId}>
  <button
    type="button"
    id={triggerId}
    aria-haspopup="menu"
    aria-expanded={isOpen}
    aria-controls={isOpen ? rootStore.floatingId : undefined}
    data-open={isOpen ? '' : undefined}
    data-has-focus-inside={hasFocusInside ? '' : undefined}
    tabindex={!isNested ? 0 : parent?.activeIndex === parentIndex ? 0 : -1}
    {@attach refAttachment}
    {...referenceProps}
  >
    {label}
  </button>

  {#if keepMounted || isOpen}
    <FloatingPortal>
      <FloatingFocusManager
        context={rootStore}
        modal={false}
        initialFocus={!isNested}
        returnFocus={!isNested}
      >
        <div
          id={rootStore.floatingId}
          role="menu"
          aria-labelledby={triggerId}
          style={!keepMounted ? undefined : isOpen ? 'visibility: visible;' : 'visibility: hidden;'}
          aria-hidden={!isOpen}
          {@attach floatAttachment}
          {...floatingProps}
        >
          {@render children?.()}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
</FloatingNode>
