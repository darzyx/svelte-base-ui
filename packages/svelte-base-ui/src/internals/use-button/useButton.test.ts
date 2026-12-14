import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { BaseUIEvent } from '../../types/index.js';
import UseButtonHost from '../__fixtures__/UseButtonHost.svelte';

describe('useButton', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('non-native button', () => {
    describe('keyboard interactions', () => {
      it.each([{ key: 'Enter' }, { key: 'Space' }])(
        'can be activated with $key key',
        async ({ key }) => {
          const user = userEvent.setup();
          const clickSpy = vi.fn();

          render(UseButtonHost, {
            props: { tag: 'span', native: false, extraProps: { onclick: clickSpy } },
          });

          const button = screen.getByRole('button');

          await user.keyboard('[Tab]');
          expect(button).toHaveFocus();

          await user.keyboard(`[${key}]`);
          expect(clickSpy).toHaveBeenCalledTimes(1);
        },
      );

      it('does not set a type prop', () => {
        let captured: Record<PropertyKey, any> | undefined;
        render(UseButtonHost, {
          props: {
            tag: 'span',
            native: false,
            onPropsCapture: (p: Record<PropertyKey, any>) => {
              captured = p;
            },
          },
        });
        expect(captured).not.toHaveProperty('type');
      });
    });
  });

  describe('param: focusableWhenDisabled', () => {
    it('allows disabled buttons to be focused', () => {
      render(UseButtonHost, {
        props: { tag: 'button', disabled: true, focusableWhenDisabled: true },
      });
      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();
    });

    it('force overrides disabled attribute when put in a composite', async () => {
      const { rerender } = render(UseButtonHost, {
        props: {
          tag: 'button',
          inCompositeRoot: true,
          disabled: true,
          focusableWhenDisabled: true,
          extraProps: { disabled: true },
          buttonKey: 'first',
        },
      });

      const verify = () => {
        const button = screen.getByRole('button');
        button.focus();
        expect(button).toHaveFocus();
      };

      verify();

      await rerender({
        tag: 'button',
        inCompositeRoot: true,
        disabled: true,
        focusableWhenDisabled: true,
        extraProps: { disabled: true },
        buttonKey: 'rerender',
      });
      verify();
    });

    it('prevents interactions except focus and blur', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleFocus = vi.fn();
      const handleBlur = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          disabled: true,
          focusableWhenDisabled: true,
          extraProps: {
            onclick: handleClick,
            onkeydown: handleKeyDown,
            onkeyup: handleKeyUp,
            onfocus: handleFocus,
            onblur: handleBlur,
          },
        },
      });

      const button = screen.getByRole('button');
      expect(document.activeElement).not.toBe(button);

      expect(handleFocus).toHaveBeenCalledTimes(0);
      await user.keyboard('[Tab]');
      expect(button).toHaveFocus();
      expect(handleFocus).toHaveBeenCalledTimes(1);

      await user.keyboard('[Enter]');
      expect(handleKeyDown).toHaveBeenCalledTimes(0);
      expect(handleClick).toHaveBeenCalledTimes(0);

      await user.keyboard('[Space]');
      expect(handleKeyUp).toHaveBeenCalledTimes(0);
      expect(handleClick).toHaveBeenCalledTimes(0);

      await user.click(button);
      expect(handleKeyDown).toHaveBeenCalledTimes(0);
      expect(handleKeyUp).toHaveBeenCalledTimes(0);
      expect(handleClick).toHaveBeenCalledTimes(0);

      expect(handleBlur).toHaveBeenCalledTimes(0);
      await user.keyboard('[Tab]');
      expect(handleBlur).toHaveBeenCalledTimes(1);
      expect(document.activeElement).not.toBe(button);
    });
  });

  describe('param: tabIndex', () => {
    it('returns tabIndex in getButtonProps when host component is BUTTON', () => {
      let captured: Record<PropertyKey, any> | undefined;
      render(UseButtonHost, {
        props: {
          tag: 'button',
          onPropsCapture: (p: Record<PropertyKey, any>) => {
            captured = p;
          },
        },
      });
      expect(captured?.tabindex).toBe(0);
      expect(screen.getByRole('button')).toHaveProperty('tabIndex', 0);
    });

    it('returns tabIndex in getButtonProps when host component is not BUTTON', () => {
      let captured: Record<PropertyKey, any> | undefined;
      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          onPropsCapture: (p: Record<PropertyKey, any>) => {
            captured = p;
          },
        },
      });
      expect(captured?.tabindex).toBe(0);
      expect(screen.getByRole('button')).toHaveProperty('tabIndex', 0);
    });

    it('returns tabIndex in getButtonProps if it is explicitly provided', () => {
      const customTabIndex = 3;
      render(UseButtonHost, {
        props: { tag: 'button', tabIndex: customTabIndex },
      });
      expect(screen.getByRole('button')).toHaveProperty('tabIndex', customTabIndex);
    });
  });

  describe('arbitrary props', () => {
    it('are passed to the host component', () => {
      const buttonTestId = 'button-test-id';
      render(UseButtonHost, {
        props: { tag: 'button', extraProps: { 'data-testid': buttonTestId } },
      });
      expect(screen.getByRole('button')).toHaveAttribute('data-testid', buttonTestId);
    });
  });

  describe('event handlers', () => {
    it('key: Space fires keyup then click on non-composite buttons', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          extraProps: { onkeydown: handleKeyDown, onkeyup: handleKeyUp, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(0);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('key: Space fires keydown then click on composite buttons', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          composite: true,
          extraProps: {
            tabindex: 0,
            onkeydown: handleKeyDown,
            onkeyup: handleKeyUp,
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('key: Space fires keydown then click on composite links', () => {
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'a',
          native: false,
          composite: true,
          extraProps: { onclick: handleClick },
        },
      });

      const link = screen.getByRole('button');
      link.focus();
      expect(link).toHaveFocus();

      fireEvent.keyDown(link, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(link, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('does not click composite links when Space is prevented for text navigation', () => {
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'a',
          native: false,
          composite: true,
          extraProps: {
            role: 'menuitem',
            onkeydown: (e: KeyboardEvent) => e.preventDefault(),
            onclick: handleClick,
          },
        },
      });

      const link = screen.getByRole('menuitem');
      link.focus();
      expect(link).toHaveFocus();

      fireEvent.keyDown(link, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('does not click composite gridcells when Space is prevented', () => {
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'div',
          native: false,
          composite: true,
          extraProps: {
            role: 'gridcell',
            tabindex: 0,
            onkeydown: (e: KeyboardEvent) => e.preventDefault(),
            onclick: handleClick,
          },
        },
      });

      const gridcell = screen.getByRole('gridcell');
      gridcell.focus();
      expect(gridcell).toHaveFocus();

      fireEvent.keyDown(gridcell, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('clicks composite switches when Space is prevented', () => {
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'div',
          native: false,
          composite: true,
          extraProps: {
            role: 'switch',
            tabindex: 0,
            onkeydown: (e: KeyboardEvent) => e.preventDefault(),
            onclick: handleClick,
          },
        },
      });

      const switchElement = screen.getByRole('switch');
      switchElement.focus();
      expect(switchElement).toHaveFocus();

      fireEvent.keyDown(switchElement, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('key: Space fires keydown then click on native composite buttons', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'button',
          composite: true,
          extraProps: { onkeydown: handleKeyDown, onkeyup: handleKeyUp, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('does not fire duplicate clicks for Space on native composite buttons', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: { tag: 'button', composite: true, extraProps: { onclick: handleClick } },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      await user.keyboard('[Space]');
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('fires a single click for nested non-native composite buttons', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          nestedNonNativeComposite: true,
          extraProps: { tabindex: 0, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      await user.keyboard('[Space]');
      expect(handleClick).toHaveBeenCalledTimes(1);

      await user.keyboard('[Enter]');
      expect(handleClick).toHaveBeenCalledTimes(2);
    });

    it('key: Space preserves native submit semantics on composite buttons', () => {
      const handleSubmit = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
      });

      render(UseButtonHost, {
        props: {
          tag: 'button',
          composite: true,
          formMode: 'submit',
          onSubmit: handleSubmit,
          extraProps: { type: 'submit' },
          label: 'Submit',
        },
      });

      const button = screen.getByRole('button', { name: 'Submit' });
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleSubmit).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    it('key: Space preserves native reset semantics on composite buttons', () => {
      const handleReset = vi.fn((event: Event) => {
        event.preventDefault();
      });

      render(UseButtonHost, {
        props: {
          tag: 'button',
          composite: true,
          formMode: 'reset',
          onReset: handleReset,
          extraProps: { type: 'reset' },
          label: 'Reset',
        },
      });

      const button = screen.getByRole('button', { name: 'Reset' });
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleReset).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleReset).toHaveBeenCalledTimes(1);
    });

    it('does not click composite buttons when keydown calls preventBaseUIHandler', () => {
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          composite: true,
          extraProps: {
            tabindex: 0,
            onkeydown: (e: BaseUIEvent<KeyboardEvent>) => e.preventBaseUIHandler(),
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('does not click non-composite buttons when keydown/keyup calls preventBaseUIHandler', () => {
      const handleClick = vi.fn();
      const prevent = (e: BaseUIEvent<KeyboardEvent>) => e.preventBaseUIHandler();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          extraProps: {
            tabindex: 0,
            onkeydown: prevent,
            onkeyup: prevent,
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalledTimes(0);

      fireEvent.keyDown(button, { key: ' ' });
      fireEvent.keyUp(button, { key: ' ' });
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('key: Enter does not click non-native buttons when keydown calls preventDefault', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          extraProps: {
            tabindex: 0,
            onkeydown: (e: KeyboardEvent) => e.preventDefault(),
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      await user.keyboard('[Enter]');
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('key: Space does not click non-native buttons when keyup calls preventDefault', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          extraProps: {
            tabindex: 0,
            onkeyup: (e: KeyboardEvent) => e.preventDefault(),
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      await user.keyboard('[Space]');
      expect(handleClick).toHaveBeenCalledTimes(0);
    });

    it('key: Space fires keydown then click when in composite root context', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          inCompositeRoot: true,
          extraProps: {
            tabindex: 0,
            onkeydown: handleKeyDown,
            onkeyup: handleKeyUp,
            onclick: handleClick,
          },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('key: Space fires keydown then click on native buttons in composite root context', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'button',
          inCompositeRoot: true,
          extraProps: { onkeydown: handleKeyDown, onkeyup: handleKeyUp, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('`composite=false` keeps keyup activation inside composite root context', () => {
      const handleKeyDown = vi.fn();
      const handleKeyUp = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          inCompositeRoot: true,
          composite: false,
          extraProps: { onkeydown: handleKeyDown, onkeyup: handleKeyUp, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      fireEvent.keyDown(button, { key: ' ' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(0);

      fireEvent.keyUp(button, { key: ' ' });
      expect(handleKeyUp).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('key: Enter fires keydown then click on non-native buttons', () => {
      const handleKeyDown = vi.fn();
      const handleClick = vi.fn();

      render(UseButtonHost, {
        props: {
          tag: 'span',
          native: false,
          extraProps: { onkeydown: handleKeyDown, onclick: handleClick },
        },
      });

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      expect(handleKeyDown).toHaveBeenCalledTimes(0);
      fireEvent.keyDown(button, { key: 'Enter' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('dev warnings', () => {
    it('errors if nativeButton=true but ref is not a button', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      render(UseButtonHost, {
        props: { tag: 'span', native: true },
      });
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Base UI: A component that acts as a button expected a native <button> because ' +
            'the `nativeButton` prop is true.',
        ),
      );
    });

    it('errors if nativeButton=false but ref is a button', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      render(UseButtonHost, {
        props: { tag: 'button', native: false },
      });
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Base UI: A component that acts as a button expected a non-<button> because ' +
            'the `nativeButton` prop is false.',
        ),
      );
    });
  });
});
