<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createCompositeRoot } from '../../internals/composite/index.js';
  import { EMPTY_ARRAY } from '../../utils/empty.js';
  import { tabsStateAttributesMapping } from '../root/stateAttributesMapping.js';
  import { useTabsRootContext } from '../root/TabsRootContext.svelte.js';
  import { setTabsListContext } from './TabsListContext.svelte.js';
  import type { TabsListProps, TabsListState, TabsTabMetadata } from '../types.js';

  let {
    activateOnFocus = false,
    loopFocus = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: TabsListProps = $props();

  const root = useTabsRootContext();

  let highlightedTabIndex = $state(0);
  let tabsListElement = $state.raw<HTMLElement | null>(null);

  const indicatorUpdateListeners = new Set<() => void>();
  const tabResizeElements = new Set<HTMLElement>();
  let resizeObserver: ResizeObserver | null = null;

  $effect.pre(() => {
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const ro = new ResizeObserver(() => {
      indicatorUpdateListeners.forEach((listener) => listener());
    });
    resizeObserver = ro;
    if (tabsListElement) {
      ro.observe(tabsListElement);
    }
    tabResizeElements.forEach((el) => ro.observe(el));

    return () => {
      ro.disconnect();
      resizeObserver = null;
    };
  });

  function registerIndicatorUpdateListener(listener: () => void): () => void {
    indicatorUpdateListeners.add(listener);
    return () => {
      indicatorUpdateListeners.delete(listener);
    };
  }

  function registerTabResizeObserverElement(element: HTMLElement): () => void {
    tabResizeElements.add(element);
    resizeObserver?.observe(element);
    return () => {
      tabResizeElements.delete(element);
      resizeObserver?.unobserve(element);
    };
  }

  const composite = createCompositeRoot<TabsTabMetadata>({
    orientation: () => root.orientation,
    loopFocus: () => loopFocus,
    enableHomeAndEndKeys: () => true,
    stopEventPropagation: () => true,
    highlightedIndex: () => highlightedTabIndex,
    onHighlightedIndexChange: (next) => {
      highlightedTabIndex = next;
    },
    onMapChange: (map) => {
      root.setTabMap(map);
    },
    disabledIndices: () => EMPTY_ARRAY,
    getRootElement: () => tabsListElement,
  });

  setTabsListContext({
    get activateOnFocus() {
      return activateOnFocus;
    },
    get tabsListElement() {
      return tabsListElement;
    },
    registerIndicatorUpdateListener,
    registerTabResizeObserverElement,
  });

  const componentState = $derived<TabsListState>({
    orientation: root.orientation,
    tabActivationDirection: root.tabActivationDirection,
  });

  const renderProps = $derived([
    composite.props,
    {
      'aria-orientation': root.orientation === 'vertical' ? 'vertical' : undefined,
      role: 'tablist',
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={tabsStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    tabsListElement = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
