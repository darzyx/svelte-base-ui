import {
  getComputedStyle,
  getParentNode,
  isHTMLElement,
  isLastTraversableNode,
} from '@floating-ui/utils/dom';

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

/**
 * The element's layout offset from the ancestor's padding box. Measures both from the top of their
 * `offsetParent` chains, so it works whether or not the ancestor is positioned.
 */
export function getLayoutOffset(
  element: HTMLElement,
  ancestor: HTMLElement,
): { left: number; top: number } {
  const elementOffset = getCumulativeOffset(element);
  const ancestorOffset = getCumulativeOffset(ancestor);

  let left = elementOffset.left - ancestorOffset.left - ancestor.clientLeft;
  let top = elementOffset.top - ancestorOffset.top - ancestor.clientTop;

  // Layout offsets ignore scrolling, so subtract the scroll of containers between the element and
  // the ancestor (`getParentNode` crosses shadow boundaries). The ancestor's own scroll is left
  // out: the element scrolls along with it.
  let node: Node | null = getParentNode(element);
  while (isHTMLElement(node) && node !== ancestor && !isLastTraversableNode(node)) {
    left -= node.scrollLeft;
    top -= node.scrollTop;
    node = getParentNode(node);
  }

  return { left, top };
}

function getScrollTarget(
  scrollContainer: HTMLElement,
  element: HTMLElement,
  isHorizontal: boolean,
  enabled: boolean,
  preferEnd: boolean,
): number {
  const start = isHorizontal ? 'Left' : 'Top';
  const end = isHorizontal ? 'Right' : 'Bottom';
  const size = isHorizontal ? 'Width' : 'Height';
  const scroll = scrollContainer[`scroll${start}` as const];
  const clientSize = scrollContainer[`client${size}` as const];

  if (enabled && clientSize < scrollContainer[`scroll${size}` as const]) {
    const offset = getLayoutOffset(element, scrollContainer)[isHorizontal ? 'left' : 'top'];
    const containerStyles = getComputedStyle(scrollContainer);
    const elementStyles = getComputedStyle(element);
    const paddingStart = parseFloat(containerStyles[`scrollPadding${start}` as const]) || 0;
    const paddingEnd = parseFloat(containerStyles[`scrollPadding${end}` as const]) || 0;
    const startEdge = offset - (parseFloat(elementStyles[`scrollMargin${start}` as const]) || 0);
    const endEdge =
      offset +
      element[`offset${size}` as const] +
      (parseFloat(elementStyles[`scrollMargin${end}` as const]) || 0);
    const overflowsStart = startEdge < scroll + paddingStart;

    if (endEdge > scroll + clientSize - paddingEnd && (preferEnd || !overflowsStart)) {
      return endEdge - clientSize + paddingEnd;
    }
    if (overflowsStart) {
      return startEdge - paddingStart;
    }
  }

  return scroll;
}

export function scrollTabIntoViewIfNeeded(
  scrollContainer: HTMLElement | null,
  element: HTMLElement | null,
  direction: 'ltr' | 'rtl',
  orientation: 'horizontal' | 'vertical' | 'both',
): void {
  if (!scrollContainer || !element || !scrollContainer.scrollTo) {
    return;
  }

  const left = getScrollTarget(
    scrollContainer,
    element,
    true,
    orientation !== 'vertical',
    direction === 'ltr',
  );
  const top = getScrollTarget(scrollContainer, element, false, orientation !== 'horizontal', false);

  if (left !== scrollContainer.scrollLeft || top !== scrollContainer.scrollTop) {
    scrollContainer.scrollTo({ left, top, behavior: 'auto' });
  }
}
