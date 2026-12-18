export const POPUP_WIDTH = '--popup-width';
export const POPUP_HEIGHT = '--popup-height';
export const POSITIONER_WIDTH = '--positioner-width';
export const POSITIONER_HEIGHT = '--positioner-height';

export function setPopupSize(popup: HTMLElement, width: number, height: number): void {
  popup.style.setProperty(POPUP_WIDTH, `${width}px`);
  popup.style.setProperty(POPUP_HEIGHT, `${height}px`);
}

export function setPositionerSize(positioner: HTMLElement, width: number, height: number): void {
  positioner.style.setProperty(POSITIONER_WIDTH, `${width}px`);
  positioner.style.setProperty(POSITIONER_HEIGHT, `${height}px`);
}

export function setSharedFixedSize(
  popup: HTMLElement,
  positioner: HTMLElement,
  width: number,
  height: number,
): void {
  setPopupSize(popup, width, height);
  setPositionerSize(positioner, width, height);
}
