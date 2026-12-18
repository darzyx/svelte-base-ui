import { isElement } from '@floating-ui/utils/dom';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { contains, getTarget, isInteractiveElement } from '../../floating/index.js';
import type { BaseUIEvent } from '../../types/index.js';
import type { ComboboxStore } from '../store/ComboboxStore.svelte.js';

export function handleInputPress(
  event: BaseUIEvent<MouseEvent>,
  store: Pick<ComboboxStore, 'openOnInputClick' | 'inputElement' | 'setOpen'>,
  disabled: boolean,
  shouldIgnoreTarget?: ((target: Element | null) => boolean) | undefined,
): void {
  if (event.baseUIHandlerPrevented) {
    return;
  }

  const target = getTarget(event);
  const targetElement = isElement(target) ? target : null;
  const currentTarget = isElement(event.currentTarget) ? event.currentTarget : null;

  if (targetElement && currentTarget && !contains(currentTarget, targetElement)) {
    return;
  }

  if (
    targetElement !== currentTarget &&
    (shouldIgnoreTarget?.(targetElement) || isInteractiveElement(targetElement, currentTarget))
  ) {
    return;
  }

  event.preventDefault();

  if (disabled) {
    return;
  }

  store.inputElement?.focus();

  if (store.openOnInputClick) {
    store.setOpen(true, createChangeEventDetails(REASONS.inputPress, event));
  }
}
