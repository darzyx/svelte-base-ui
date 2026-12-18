import { isEventFromCurrentTarget } from '../../floating/utils/element.js';

export interface FocusableWhenDisabledParameters {
  focusableWhenDisabled?: boolean | undefined;
  /** Which keys to prevent by default when the disabled item has focus. */
  disabledKeys?: 'all' | 'activation' | undefined;
  disabled: boolean;
  composite?: boolean | undefined;
  tabIndex?: number | undefined;
  isNativeButton: boolean;
}

export type FocusableWhenDisabledProps = {
  'aria-disabled'?: boolean | undefined;
  disabled?: boolean | undefined;
  onkeydown: (event: KeyboardEvent) => void;
  tabindex?: number | undefined;
};

export function getFocusableWhenDisabledProps(
  parameters: FocusableWhenDisabledParameters,
): FocusableWhenDisabledProps {
  const {
    focusableWhenDisabled,
    disabledKeys = 'all',
    disabled,
    composite = false,
    tabIndex = 0,
    isNativeButton,
  } = parameters;

  const isFocusableComposite = composite && focusableWhenDisabled !== false;
  const isNonFocusableComposite = composite && focusableWhenDisabled === false;

  const additionalProps: FocusableWhenDisabledProps = {
    onkeydown(event: KeyboardEvent) {
      if (
        disabled &&
        focusableWhenDisabled &&
        event.key !== 'Tab' &&
        (disabledKeys === 'all' || event.key === ' ' || event.key === 'Enter') &&
        isEventFromCurrentTarget(event)
      ) {
        event.preventDefault();
      }
    },
  };

  if (!composite) {
    additionalProps.tabindex = tabIndex;

    if (!isNativeButton && disabled) {
      additionalProps.tabindex = focusableWhenDisabled ? tabIndex : -1;
    }
  }

  if (
    (isNativeButton && (focusableWhenDisabled || isFocusableComposite)) ||
    (!isNativeButton && disabled)
  ) {
    additionalProps['aria-disabled'] = disabled;
  }

  if (isNativeButton && (!focusableWhenDisabled || isNonFocusableComposite)) {
    additionalProps.disabled = disabled;
  }

  return additionalProps;
}
