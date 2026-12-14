import { getContext, setContext } from 'svelte';
import type { PopoverStore } from '../store/PopoverStore.svelte.js';

const POPOVER_ROOT_KEY = Symbol('PopoverRootContext');

export function setPopoverRootContext<Payload = unknown>(store: PopoverStore<Payload>): void {
  setContext(POPOVER_ROOT_KEY, store);
}

export function usePopoverRootContext<Payload = unknown>(
  optional?: false,
): PopoverStore<Payload>;
export function usePopoverRootContext<Payload = unknown>(
  optional: true,
): PopoverStore<Payload> | null;
export function usePopoverRootContext<Payload = unknown>(
  optional = false,
): PopoverStore<Payload> | null {
  const ctx = getContext<PopoverStore<Payload> | undefined>(POPOVER_ROOT_KEY);
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: Popover parts must be placed within <Popover.Root> (or bound via a Popover.Handle).',
    );
  }
  return ctx ?? null;
}
