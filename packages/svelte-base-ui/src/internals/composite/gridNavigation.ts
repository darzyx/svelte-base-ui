import {
  ARROW_DOWN,
  ARROW_LEFT,
  ARROW_RIGHT,
  createGridCellMap,
  getGridCellIndexOfCorner,
  getGridCellIndices,
  getGridNavigatedIndex,
  isListIndexDisabled,
  type DisabledIndices,
} from './composite.js';

export interface CompositeGridItemSize {
  width: number;
  height: number;
}

export interface CompositeGridConfig {
  cols: number;
  dense?: boolean | undefined;
  itemSizes?: CompositeGridItemSize[] | undefined;
}

export interface CompositeGridNavigationState {
  event: KeyboardEvent;
  elements: Array<HTMLElement | null>;
  highlightedIndex: number;
  minIndex: number;
  maxIndex: number;
  orientation: 'horizontal' | 'vertical' | 'both';
  loopFocus: boolean;
  onLoop?: ((event: KeyboardEvent, prevIndex: number, nextIndex: number) => number) | undefined;
  disabledIndices?: DisabledIndices | undefined;
  rtl: boolean;
}

export type CompositeGridNavigator = (state: CompositeGridNavigationState) => number;

/**
 * Builds the tree-shakeable grid navigation handler passed to `createCompositeRoot` via `grid`.
 */
export function gridNavigation(config: CompositeGridConfig): CompositeGridNavigator {
  const { cols, dense = false, itemSizes } = config;

  return (state) => {
    const {
      disabledIndices,
      elements,
      event,
      highlightedIndex,
      loopFocus,
      maxIndex,
      minIndex,
      onLoop,
      orientation,
      rtl,
    } = state;

    const sizes =
      itemSizes ||
      Array.from({ length: elements.length }, () => ({
        width: 1,
        height: 1,
      }));

    const cellMap = createGridCellMap(sizes, cols, dense);
    const minGridIndex = cellMap.findIndex(
      (index) => index != null && !isListIndexDisabled(elements, index, disabledIndices),
    );
    const maxGridIndex = cellMap.reduce(
      (foundIndex: number, index, cellIndex) =>
        index != null && !isListIndexDisabled(elements, index, disabledIndices)
          ? cellIndex
          : foundIndex,
      -1,
    );

    const disabledArray =
      typeof disabledIndices === 'function'
        ? elements.map((_, idx) => (disabledIndices(idx) ? idx : undefined))
        : disabledIndices;

    const cellIndex = getGridNavigatedIndex(
      cellMap.map((itemIndex) => (itemIndex != null ? elements[itemIndex] : null)),
      {
        event,
        orientation,
        loopFocus,
        onLoop,
        cols,
        disabledIndices: getGridCellIndices(
          [
            ...(disabledArray ||
              elements.map((_, index) =>
                isListIndexDisabled(elements, index) ? index : undefined,
              )),
            undefined,
          ],
          cellMap,
        ),
        minIndex: minGridIndex,
        maxIndex: maxGridIndex,
        prevIndex: getGridCellIndexOfCorner(
          highlightedIndex > maxIndex ? minIndex : highlightedIndex,
          sizes,
          cellMap,
          cols,
          event.key === ARROW_DOWN
            ? 'bl'
            : event.key === (rtl ? ARROW_LEFT : ARROW_RIGHT)
              ? 'tr'
              : 'tl',
        ),
        rtl,
      },
    );

    return cellMap[cellIndex] as number;
  };
}
