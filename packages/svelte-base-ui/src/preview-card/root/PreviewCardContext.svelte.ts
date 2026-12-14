import { getContext, setContext } from 'svelte';
import type { PreviewCardStore } from '../store/PreviewCardStore.svelte.js';
import type { Align, Side } from '../../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../../types/index.js';

const PREVIEW_CARD_ROOT_KEY = Symbol('PreviewCardRootContext');
const PREVIEW_CARD_POSITIONER_KEY = Symbol('PreviewCardPositionerContext');

export function setPreviewCardRootContext<Payload = unknown>(
  store: PreviewCardStore<Payload>,
): void {
  setContext(PREVIEW_CARD_ROOT_KEY, store);
}

export function usePreviewCardRootContext<Payload = unknown>(
  optional?: false,
): PreviewCardStore<Payload>;
export function usePreviewCardRootContext<Payload = unknown>(
  optional: true,
): PreviewCardStore<Payload> | null;
export function usePreviewCardRootContext<Payload = unknown>(
  optional = false,
): PreviewCardStore<Payload> | null {
  const ctx = getContext<PreviewCardStore<Payload> | undefined>(PREVIEW_CARD_ROOT_KEY);
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: PreviewCardRootContext is missing. PreviewCard parts must be placed within <PreviewCard.Root>.',
    );
  }
  return ctx ?? null;
}

export interface PreviewCardPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement: (el: Element | null) => void;
}

export function setPreviewCardPositionerContext(value: PreviewCardPositionerContextValue): void {
  setContext(PREVIEW_CARD_POSITIONER_KEY, value);
}

export function usePreviewCardPositionerContext(): PreviewCardPositionerContextValue {
  const ctx = getContext<PreviewCardPositionerContextValue | undefined>(
    PREVIEW_CARD_POSITIONER_KEY,
  );
  if (!ctx) {
    throw new Error(
      'Base UI: PreviewCardPositionerContext is missing. PreviewCardPositioner parts must be placed within <PreviewCard.Positioner>.',
    );
  }
  return ctx;
}
