export const POPUP_WIDTH = '--popup-width';
export const POPUP_HEIGHT = '--popup-height';
export const POSITIONER_WIDTH = '--positioner-width';
export const POSITIONER_HEIGHT = '--positioner-height';

export function setSharedFixedSize(
  popupElement: HTMLElement,
  positionerElement: HTMLElement,
  width: number,
  height: number,
): void {
  popupElement.style.setProperty(POPUP_WIDTH, `${width}px`);
  popupElement.style.setProperty(POPUP_HEIGHT, `${height}px`);
  positionerElement.style.setProperty(POSITIONER_WIDTH, `${width}px`);
  positionerElement.style.setProperty(POSITIONER_HEIGHT, `${height}px`);
}
