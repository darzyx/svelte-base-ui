import type { InteractionType } from '../../floating/types.js';
import { FOCUSABLE_ATTRIBUTE } from '../../floating/utils/constants.js';
import type { TransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
import type { StyleProperties } from '../../types/index.js';

export const FOCUSABLE_POPUP_PROPS: Record<string, any> = {
  [FOCUSABLE_ATTRIBUTE]: '',
  tabindex: -1,
};

export function createDefaultInitialFocus(
  getPopupElement: () => HTMLElement | null,
): (openType: InteractionType) => boolean | HTMLElement | null {
  return (openType) => {
    if (openType === 'touch') {
      return getPopupElement();
    }
    return true;
  };
}

export function getDisabledMountTransitionStyles(
  transitionStatus: TransitionStatus | undefined,
): { style?: StyleProperties } {
  if (transitionStatus === 'starting') {
    return {
      style: {
        transition: 'none',
      },
    };
  }
  return {};
}
