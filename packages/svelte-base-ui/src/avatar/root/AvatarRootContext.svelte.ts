import { createContext } from 'svelte';
import type { ImageLoadingStatus } from '../types.js';

export interface AvatarRootContextValue {
  readonly imageLoadingStatus: ImageLoadingStatus;
  setImageLoadingStatus: (status: ImageLoadingStatus) => void;
}

const [getAvatarRootInternal, setAvatarRootInternal] = createContext<AvatarRootContextValue>();

export function setAvatarRootContext(value: AvatarRootContextValue): void {
  setAvatarRootInternal(value);
}

export function useAvatarRootContext(): AvatarRootContextValue {
  const ctx = getAvatarRootInternal();
  if (!ctx) {
    throw new Error('Base UI: Avatar parts must be rendered within Avatar.Root.');
  }
  return ctx;
}
