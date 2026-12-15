import type { BaseUIComponentProps } from '../types/index.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export type ImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface AvatarRootState {
  imageLoadingStatus: ImageLoadingStatus;
}

export interface AvatarRootProps extends BaseUIComponentProps<
  'span',
  AvatarRootState,
  HTMLSpanElement
> {}

export interface AvatarImageState extends AvatarRootState {
  transitionStatus: TransitionStatus;
}

export interface AvatarImageProps extends BaseUIComponentProps<
  'img',
  AvatarImageState,
  HTMLImageElement
> {
  onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
  keepMounted?: boolean | undefined;
}

export interface AvatarFallbackState extends AvatarRootState {}

export interface AvatarFallbackProps extends BaseUIComponentProps<
  'span',
  AvatarFallbackState,
  HTMLSpanElement
> {
  delay?: number | undefined;
}
