import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { AvatarRootState } from '../types.js';

export const avatarStateAttributesMapping: StateAttributesMapping<AvatarRootState> = {
  imageLoadingStatus: () => null,
};
