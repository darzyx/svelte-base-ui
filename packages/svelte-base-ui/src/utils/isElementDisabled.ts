export function isElementDisabled(element: HTMLElement | null): boolean {
  return (
    element == null ||
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true'
  );
}
