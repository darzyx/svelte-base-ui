<script lang="ts">
  import { getParentNode, isHTMLElement, isLastTraversableNode } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import PrehydrationScript from '../../internals/PrehydrationScript.svelte';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { getCssDimensions } from '../../utils/getCssDimensions.js';
  import { getElementTransform } from '../../utils/getElementTransform.js';
  import type { StyleProperties } from '../../types/index.js';
  import { tabsStateAttributesMapping } from '../root/stateAttributesMapping.js';
  import { useTabsRootContext } from '../root/TabsRootContext.svelte.js';
  import { useTabsListContext } from '../list/TabsListContext.svelte.js';
  import { tabsIndicatorPrehydrationScript } from './prehydrationScript.js';
  import type { TabsIndicatorProps, TabsIndicatorState } from '../types.js';

  const MAX_LAYOUT_ROUNDING_ERROR = 2;

  const stateAttributesMapping: StateAttributesMapping<TabsIndicatorState> = {
    ...tabsStateAttributesMapping,
    activeTabPosition: () => null,
    activeTabSize: () => null,
  };

  function getCumulativeOffset(element: HTMLElement): { left: number; top: number } {
    let left = 0;
    let top = 0;
    let currentElement: HTMLElement | null = element;
    while (currentElement != null) {
      left += currentElement.offsetLeft;
      top += currentElement.offsetTop;
      const offsetParent = currentElement.offsetParent as HTMLElement | null;
      if (offsetParent != null) {
        left += offsetParent.clientLeft;
        top += offsetParent.clientTop;
      }
      currentElement = offsetParent;
    }
    return { left, top };
  }

  function getLayoutOffset(element: HTMLElement, ancestor: HTMLElement): { left: number; top: number } {
    const elementOffset = getCumulativeOffset(element);
    const ancestorOffset = getCumulativeOffset(ancestor);
    let left = elementOffset.left - ancestorOffset.left - ancestor.clientLeft;
    let top = elementOffset.top - ancestorOffset.top - ancestor.clientTop;

    let node: Node | null = getParentNode(element);
    while (isHTMLElement(node) && node !== ancestor && !isLastTraversableNode(node)) {
      left -= node.scrollLeft;
      top -= node.scrollTop;
      node = getParentNode(node);
    }
    return { left, top };
  }

  function resolveTranslateLength(value: string | undefined, referenceSize: number): number {
    if (!value) return 0;
    const numeric = parseFloat(value);
    if (!Number.isFinite(numeric)) return 0;
    return value.endsWith('%') ? (numeric / 100) * referenceSize : numeric;
  }

  function getActiveTabTranslation(element: HTMLElement): { x: number; y: number } {
    const computedStyle = ownerWindow(element).getComputedStyle(element);
    const { x, y } = getElementTransform(element, computedStyle);
    let translateX = x;
    let translateY = y;
    const translate = (computedStyle as CSSStyleDeclaration & { translate?: string }).translate;
    if (translate && translate !== 'none') {
      const parts = translate.split(' ');
      translateX += resolveTranslateLength(parts[0], element.offsetWidth);
      translateY += resolveTranslateLength(parts[1], element.offsetHeight);
    }
    return { x: translateX, y: translateY };
  }

  let {
    renderBeforeHydration = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: TabsIndicatorProps = $props();

  const root = useTabsRootContext();
  const list = useTabsListContext();

  let measureTick = $state(0);

  $effect(() => {
    return list.registerIndicatorUpdateListener(() => {
      measureTick += 1;
    });
  });

  const measurement = $derived.by(() => {
    void measureTick;
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    let width = 0;
    let height = 0;
    let isTabSelected = false;

    const tabsListEl = list.tabsListElement;
    if (root.value != null && tabsListEl != null) {
      const activeTab = root.getTabElementBySelectedValue(root.value);
      if (activeTab != null) {
        isTabSelected = true;
        const { width: computedWidth, height: computedHeight } = getCssDimensions(activeTab);
        const { width: tabListWidth, height: tabListHeight } = getCssDimensions(tabsListEl);
        const tabRect = activeTab.getBoundingClientRect();
        const tabsListRect = tabsListEl.getBoundingClientRect();
        const scaleX = tabListWidth > 0 ? tabsListRect.width / tabListWidth : 1;
        const scaleY = tabListHeight > 0 ? tabsListRect.height / tabListHeight : 1;

        const layoutOffset = getLayoutOffset(activeTab, tabsListEl);
        left = layoutOffset.left;
        top = layoutOffset.top;

        const rectLeft =
          (tabRect.left - tabsListRect.left) / scaleX +
          tabsListEl.scrollLeft -
          tabsListEl.clientLeft;
        const rectTop =
          (tabRect.top - tabsListRect.top) / scaleY +
          tabsListEl.scrollTop -
          tabsListEl.clientTop;

        const tabTranslation = getActiveTabTranslation(activeTab);
        if (
          Math.abs(rectLeft - tabTranslation.x - left) <= MAX_LAYOUT_ROUNDING_ERROR &&
          Math.abs(rectTop - tabTranslation.y - top) <= MAX_LAYOUT_ROUNDING_ERROR
        ) {
          left = rectLeft;
          top = rectTop;
        }

        width = computedWidth;
        height = computedHeight;
        right = tabsListEl.scrollWidth - left - width;
        bottom = tabsListEl.scrollHeight - top - height;
      }
    }

    return { left, right, top, bottom, width, height, isTabSelected };
  });

  const indicatorStyle = $derived<StyleProperties | undefined>(
    measurement.isTabSelected
      ? {
          '--active-tab-left': `${measurement.left}px`,
          '--active-tab-right': `${measurement.right}px`,
          '--active-tab-top': `${measurement.top}px`,
          '--active-tab-bottom': `${measurement.bottom}px`,
          '--active-tab-width': `${measurement.width}px`,
          '--active-tab-height': `${measurement.height}px`,
        }
      : undefined,
  );

  const displayIndicator = $derived(
    measurement.isTabSelected && measurement.width > 0 && measurement.height > 0,
  );

  const componentState = $derived<TabsIndicatorState>({
    orientation: root.orientation,
    tabActivationDirection: root.tabActivationDirection,
    activeTabPosition: measurement.isTabSelected
      ? {
          left: measurement.left,
          right: measurement.right,
          top: measurement.top,
          bottom: measurement.bottom,
        }
      : null,
    activeTabSize: measurement.isTabSelected
      ? { width: measurement.width, height: measurement.height }
      : null,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      style: indicatorStyle,
      hidden: !displayIndicator,
    },
    restProps,
  ]);
</script>

{#if root.value != null}
  <Render
    defaultTagName="span"
    {render}
    state={componentState}
    {stateAttributesMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    props={renderProps}
  >
    {@render children?.()}
  </Render>
  {#if renderBeforeHydration}
    <PrehydrationScript script={tabsIndicatorPrehydrationScript} />
  {/if}
{/if}
