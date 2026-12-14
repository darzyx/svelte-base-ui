import { gridNavigation, type ListGridNavigator } from '../gridNavigation.js';

export function gridNavigationWithColumns(cols: number): ListGridNavigator {
  return (
    event,
    prevIndex,
    list,
    orientation,
    loopFocus,
    rtl,
    disabledIndices,
    minIndex,
    maxIndex,
  ) =>
    gridNavigation(
      event,
      prevIndex,
      list,
      orientation,
      loopFocus,
      rtl,
      disabledIndices,
      minIndex,
      maxIndex,
      cols,
    );
}
