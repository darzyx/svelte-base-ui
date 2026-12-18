import { isHTMLElement } from '@floating-ui/utils/dom';
import type { Attachment } from 'svelte/attachments';
import { error } from '../../utils/log.js';
import { isDev } from '../../utils/env.js';
import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
import { makeEventPreventable, mergeProps } from '../../merge-props/index.js';
import { isEventFromCurrentTarget } from '../../floating/utils/element.js';
import { useCompositeRootContext } from '../composite/index.js';
import { getFocusableWhenDisabledProps } from './createFocusableWhenDisabled.js';
import type { BaseUIEvent } from '../../types/index.js';

export interface CreateButtonParameters {
  disabled?: () => boolean;
  focusableWhenDisabled?: () => boolean | undefined;
  disabledKeys?: () => 'all' | 'activation' | undefined;
  tabIndex?: () => number | undefined;
  native?: () => boolean;
  composite?: () => boolean | undefined;
}

export interface CreateButtonReturnValue {
  getButtonProps: (externalProps?: Record<PropertyKey, any>) => Record<PropertyKey, any>;
  buttonAttachment: Attachment<HTMLElement>;
}

function isButtonElement(elem: Element | null): elem is HTMLButtonElement {
  return isHTMLElement(elem) && elem.tagName === 'BUTTON';
}

function isValidLinkElement(elem: Element | null): elem is HTMLAnchorElement {
  return isHTMLElement(elem) && elem.tagName === 'A' && Boolean((elem as HTMLAnchorElement).href);
}

/**
 * Svelte 5 equivalent of upstream `useButton`.
 * All user-cancellable handlers flow through `getButtonProps` + `mergeProps` (ADR 003).
 * `buttonAttachment` is created ONCE per instance and handles dev-mode `nativeButton`
 * mismatch warnings and composite disabled attribute cleanup.
 */
export function createButton(parameters: CreateButtonParameters = {}): CreateButtonReturnValue {
  const compositeRootContext = useCompositeRootContext(true);

  const getDisabled = () => parameters.disabled?.() ?? false;
  const getFocusableWhenDisabled = () => parameters.focusableWhenDisabled?.();
  const getDisabledKeys = () => parameters.disabledKeys?.();
  const getTabIndex = () => parameters.tabIndex?.() ?? 0;
  const getIsNative = () => parameters.native?.() ?? true;
  const getIsComposite = () => parameters.composite?.() ?? compositeRootContext !== undefined;

  let elementRef = $state.raw<HTMLElement | null>(null);

  // Single stable attachment created once per instance
  const buttonAttachment: Attachment<HTMLElement> = (node) => {
    elementRef = node;

    $effect(() => {
      const isNativeButton = getIsNative();
      if (!isDev()) {
        return;
      }
      const isButtonTag = isButtonElement(node);
      if (isNativeButton && !isButtonTag) {
        error(
          'A component that acts as a button expected a native <button> because the ' +
            '`nativeButton` prop is true. Rendering a non-<button> removes native button ' +
            'semantics, which can impact forms and accessibility. Use a real <button> in the ' +
            '`render` snippet, or set `nativeButton` to `false`.',
        );
      } else if (!isNativeButton && isButtonTag) {
        error(
          'A component that acts as a button expected a non-<button> because the `nativeButton` ' +
            'prop is false. Rendering a <button> keeps native behavior while Base UI applies ' +
            'non-native attributes and handlers, which can add unintended extra attributes (such ' +
            'as `role` or `aria-disabled`). Use a non-<button> in the `render` snippet, or set ' +
            '`nativeButton` to `true`.',
        );
      }
    });

    $effect.pre(() => {
      if (!isButtonElement(node)) {
        return;
      }
      const disabled = getDisabled();
      const isCompositeItem = getIsComposite();
      const fwdProps = getFocusableWhenDisabledProps({
        focusableWhenDisabled: getFocusableWhenDisabled(),
        disabled,
        composite: isCompositeItem,
        tabIndex: getTabIndex(),
        isNativeButton: getIsNative(),
      });
      if (isCompositeItem && disabled && fwdProps.disabled === undefined && node.disabled) {
        node.disabled = false;
      }
    });

    return () => {
      if (elementRef === node) {
        elementRef = null;
      }
    };
  };

  function getButtonProps(externalProps: Record<PropertyKey, any> = {}): Record<PropertyKey, any> {
    const disabled = getDisabled();
    const isNativeButton = getIsNative();
    const isCompositeItem = getIsComposite();
    const focusableWhenDisabledProps = getFocusableWhenDisabledProps({
      focusableWhenDisabled: getFocusableWhenDisabled(),
      disabledKeys: getDisabledKeys(),
      disabled,
      composite: isCompositeItem,
      tabIndex: getTabIndex(),
      isNativeButton,
    });

    const {
      onclick: externalOnClick,
      onmousedown: externalOnMouseDown,
      onkeyup: externalOnKeyUp,
      onkeydown: externalOnKeyDown,
      onpointerdown: externalOnPointerDown,
      ...otherExternalProps
    } = externalProps;

    return mergeProps<'button'>(
      {
        onclick(event: BaseUIEvent<MouseEvent>) {
          if (disabled) {
            if (isEventFromCurrentTarget(event)) {
              event.preventDefault();
            }
            return;
          }
          externalOnClick?.(event);
        },
        onmousedown(event: BaseUIEvent<MouseEvent>) {
          if (!disabled) {
            externalOnMouseDown?.(event);
          }
        },
        onkeydown(event: BaseUIEvent<KeyboardEvent>) {
          if (disabled) {
            return;
          }

          makeEventPreventable(event);
          externalOnKeyDown?.(event);
          if (event.baseUIHandlerPrevented) {
            return;
          }

          const isCurrentTarget = event.target === event.currentTarget;
          const currentTarget = event.currentTarget as Element;
          const isButton = isButtonElement(currentTarget);
          const isLink = !isNativeButton && isValidLinkElement(currentTarget);
          const isEnterKey = event.key === 'Enter';
          const isSpaceKey = event.key === ' ';
          const role = currentTarget.getAttribute('role');
          const isTextNavigationRole =
            role?.startsWith('menuitem') || role === 'option' || role === 'gridcell';

          if (isCurrentTarget && isCompositeItem && isSpaceKey) {
            if (event.defaultPrevented && isTextNavigationRole) {
              return;
            }
            event.preventDefault();
            if (!isNativeButton || isButton) {
              event.preventBaseUIHandler();
              dispatchClickWithModifiers(currentTarget, event);
            }
            return;
          }

          if (isNativeButton || !isCurrentTarget || isLink || (!isSpaceKey && !isEnterKey)) {
            if (isCurrentTarget && isLink && isSpaceKey) {
              event.preventDefault();
            }
            return;
          }

          if (event.defaultPrevented) {
            return;
          }

          event.preventDefault();

          if (isEnterKey) {
            event.preventBaseUIHandler();
            dispatchClickWithModifiers(currentTarget, event);
          }
        },
        onkeyup(event: BaseUIEvent<KeyboardEvent>) {
          if (disabled) {
            return;
          }

          makeEventPreventable(event);
          externalOnKeyUp?.(event);

          if (
            event.target === event.currentTarget &&
            isNativeButton &&
            isCompositeItem &&
            isButtonElement(event.currentTarget as HTMLElement) &&
            event.key === ' '
          ) {
            event.preventDefault();
            return;
          }

          if (event.baseUIHandlerPrevented) {
            return;
          }

          if (
            event.target === event.currentTarget &&
            !isNativeButton &&
            !isCompositeItem &&
            !event.defaultPrevented &&
            event.key === ' '
          ) {
            event.preventBaseUIHandler();
            dispatchClickWithModifiers(event.currentTarget as Element, event);
          }
        },
        onpointerdown(event: BaseUIEvent<PointerEvent>) {
          if (disabled) {
            if (isEventFromCurrentTarget(event)) {
              event.preventDefault();
            }
            return;
          }
          externalOnPointerDown?.(event);
        },
      },
      isNativeButton ? { type: 'button' } : { role: 'button' },
      focusableWhenDisabledProps,
      otherExternalProps,
    );
  }

  return {
    getButtonProps,
    buttonAttachment,
  };
}
