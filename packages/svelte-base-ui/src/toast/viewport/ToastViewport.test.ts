import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastViewportHost from '../__fixtures__/ToastViewportHost.svelte';

describe('<Toast.Viewport />', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describeConformance(Toast.Viewport, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'provider' },
  }));

  it('rebinds owner-document listeners once across empty store cycles', async () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const iframeWindow = iframe.contentWindow;
    const iframeDocument = iframe.contentDocument;
    if (!iframeWindow || !iframeDocument) {
      throw new Error('Expected iframe window and document.');
    }
    const iframeGlobal = iframeWindow as Window & typeof globalThis;

    const portalContainer = iframeDocument.createElement('div');
    iframeDocument.body.appendChild(portalContainer);
    const addWindowListener = vi.spyOn(iframeWindow, 'addEventListener');
    const removeWindowListener = vi.spyOn(iframeWindow, 'removeEventListener');
    const addDocumentListener = vi.spyOn(iframeDocument, 'addEventListener');
    const removeDocumentListener = vi.spyOn(iframeDocument, 'removeEventListener');

    try {
      const user = userEvent.setup();
      render(ToastViewportHost, {
        mode: 'iframe-portal',
        portalContainer,
      });

      const add = screen.getByRole('button', { name: 'add alternate toast' });
      const close = screen.getByRole('button', { name: 'close alternate toast' });

      await user.click(add);
      await waitFor(() =>
        expect(iframeDocument.querySelector('[data-testid="root"]')).not.toBe(null),
      );

      expect(addWindowListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'blur')).toHaveLength(1);
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'focus')).toHaveLength(1);
      expect(
        addDocumentListener.mock.calls.filter(([type]) => type === 'pointerdown'),
      ).toHaveLength(1);

      iframeWindow.dispatchEvent(new iframeGlobal.KeyboardEvent('keydown', { key: 'F6' }));
      await tick();
      expect(iframeDocument.activeElement).toBe(
        iframeDocument.querySelector('[data-testid="alternate-viewport"]'),
      );

      await user.click(close);
      await waitFor(() =>
        expect(iframeDocument.querySelector('[data-testid="root"]')).toBe(null),
      );
      expect(removeWindowListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(
        1,
      );
      expect(removeWindowListener.mock.calls.filter(([type]) => type === 'blur')).toHaveLength(1);
      expect(removeWindowListener.mock.calls.filter(([type]) => type === 'focus')).toHaveLength(1);
      expect(
        removeDocumentListener.mock.calls.filter(([type]) => type === 'pointerdown'),
      ).toHaveLength(1);

      await user.click(add);
      await waitFor(() =>
        expect(iframeDocument.querySelector('[data-testid="root"]')).not.toBe(null),
      );
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(2);
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'blur')).toHaveLength(2);
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'focus')).toHaveLength(2);
      expect(
        addDocumentListener.mock.calls.filter(([type]) => type === 'pointerdown'),
      ).toHaveLength(2);
    } finally {
      addWindowListener.mockRestore();
      removeWindowListener.mockRestore();
      addDocumentListener.mockRestore();
      removeDocumentListener.mockRestore();
      iframe.remove();
    }
  });

  it('throws a descriptive error when rendered outside <Toast.Provider>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ToastViewportHost, { mode: 'outside-provider' })).toThrow(
        'Base UI: useToastManager must be used within <Toast.Provider>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('gets focused when F6 is pressed', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });

    await user.click(button);
    await tick();
    await user.keyboard('{F6}');
    await tick();

    expect(screen.getByTestId('viewport')).toHaveFocus();
  });

  it('focuses first toast upon tab after viewport is focused', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });

    await user.click(button);
    await tick();
    await user.keyboard('{F6}');
    await user.keyboard('{Tab}');
    await tick();

    expect(screen.getByTestId('root')).toHaveFocus();
  });

  it('returns focus to previous element when pressing shift+Tab on first toast', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });

    await user.click(button);
    await tick();
    await user.keyboard('{F6}');
    await user.tab();
    await user.tab({ shift: true });
    await tick();

    expect(button).toHaveFocus();
  });

  it('returns focus to previous element when pressing shift+Tab on last toast', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });

    await user.click(button);
    await user.click(button);
    await tick();

    await user.keyboard('{F6}');
    await user.tab(); // first toast
    await user.tab(); // first toast close button
    await user.tab(); // first toast action button
    await user.tab(); // last toast
    await user.tab(); // last toast close button
    await user.tab(); // last toast action button
    await user.tab();
    await tick();

    expect(button).toHaveFocus();
  });

  it('removes expanded on mouseleave when focus-visible not inside', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    const root = await screen.findByTestId('root');
    const viewport = screen.getByTestId('viewport');

    await fireEvent.mouseOver(root);
    await tick();
    expect(viewport).toHaveAttribute('data-expanded');

    await fireEvent.mouseOut(root);
    await tick();
    expect(viewport).not.toHaveAttribute('data-expanded');
  });

  it('keeps expanded on mouseleave when focus-visible is inside', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    const root = await screen.findByTestId('root');
    const viewport = screen.getByTestId('viewport');

    await user.keyboard('{F6}');
    await user.tab();
    await tick();

    await fireEvent.mouseOver(root);
    await tick();
    expect(viewport).toHaveAttribute('data-expanded');
    await fireEvent.mouseOut(root);
    await tick();
    expect(viewport).toHaveAttribute('data-expanded');
  });

  it('keeps expanded during an active touch swipe even if mouseleave fires', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);

    const root = await screen.findByTestId('root');
    const viewport = screen.getByTestId('viewport');

    Object.defineProperty(root, 'setPointerCapture', {
      value: () => {},
      configurable: true,
    });
    Object.defineProperty(root, 'releasePointerCapture', {
      value: () => {},
      configurable: true,
    });

    await fireEvent.pointerDown(root, {
      clientX: 100,
      clientY: 100,
      button: 0,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await fireEvent.pointerMove(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await tick();

    expect(viewport).toHaveAttribute('data-expanded');

    await fireEvent.mouseLeave(viewport);
    await tick();

    expect(viewport).toHaveAttribute('data-expanded');

    await fireEvent.pointerUp(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await tick();

    expect(viewport).not.toHaveAttribute('data-expanded');
  });

  it('keeps expanded when a touch swipe is canceled without leaving the viewport', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);

    const root = await screen.findByTestId('root');
    const viewport = screen.getByTestId('viewport');

    Object.defineProperty(root, 'setPointerCapture', {
      value: () => {},
      configurable: true,
    });

    await fireEvent.pointerDown(root, {
      clientX: 100,
      clientY: 100,
      button: 0,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await fireEvent.pointerMove(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await tick();

    expect(root).toHaveAttribute('data-swiping');
    expect(viewport).toHaveAttribute('data-expanded');

    await fireEvent.pointerCancel(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await tick();

    expect(root).not.toHaveAttribute('data-swiping');
    expect(viewport).toHaveAttribute('data-expanded');
  });

  it('collapses after a touch swipe is canceled if mouseleave already fired', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);

    const root = await screen.findByTestId('root');
    const viewport = screen.getByTestId('viewport');

    Object.defineProperty(root, 'setPointerCapture', {
      value: () => {},
      configurable: true,
    });

    await fireEvent.pointerDown(root, {
      clientX: 100,
      clientY: 100,
      button: 0,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await fireEvent.pointerMove(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });

    await fireEvent.mouseLeave(viewport);
    await fireEvent.pointerCancel(root, {
      clientX: 100,
      clientY: 120,
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
    });
    await tick();

    expect(root).not.toHaveAttribute('data-swiping');
    expect(viewport).not.toHaveAttribute('data-expanded');
  });

  describe('timers', () => {
    it('pauses timers when hovering', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.mouseOver(screen.getByTestId('root'));
      await tick();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('resumes timers when not hovering', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.mouseOver(screen.getByTestId('root'));
      await tick();

      await vi.advanceTimersByTimeAsync(5000);
      await tick();

      await fireEvent.mouseOut(screen.getByTestId('root'));
      await tick();

      await vi.advanceTimersByTimeAsync(4999);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(2);
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('pauses timers when the viewport is focused', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'F6' });
      await tick();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it.each(['hovering', 'focused'] as const)(
      'keeps timers paused while still %s after the other interaction ends',
      async (remainingInteraction) => {
        vi.useFakeTimers();
        render(ToastViewportHost);

        const addButton = screen.getByRole('button', { name: 'add' });
        addButton.focus();
        await fireEvent.click(addButton);
        await tick();
        await vi.advanceTimersByTimeAsync(1000);

        await fireEvent.keyDown(addButton, { key: 'F6' });
        await tick();

        const action = screen.getByRole('button', { name: 'action' });
        const viewport = screen.getByTestId('viewport');
        action.focus();
        await tick();
        expect(action).toHaveFocus();
        await fireEvent.mouseEnter(viewport);
        await tick();

        if (remainingInteraction === 'hovering') {
          addButton.focus();
          await tick();
        } else {
          await fireEvent.mouseLeave(viewport);
          await tick();
        }
        expect(remainingInteraction === 'hovering' ? addButton : action).toHaveFocus();

        await vi.advanceTimersByTimeAsync(5001);
        await tick();
        expect(screen.getByTestId('root')).toBeInTheDocument();

        if (remainingInteraction === 'hovering') {
          await fireEvent.mouseLeave(viewport);
          await tick();
        } else {
          addButton.focus();
          await tick();
        }
        expect(addButton).toHaveFocus();

        await vi.advanceTimersByTimeAsync(3999);
        await tick();
        expect(screen.getByTestId('root')).toBeInTheDocument();

        await vi.advanceTimersByTimeAsync(2);
        await tick();
        expect(screen.queryByTestId('root')).not.toBeInTheDocument();
      },
    );

    it('restores focus and resumes timers on shift+Tab out of the focused viewport', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await tick();
      await fireEvent.keyDown(button, { key: 'F6' });
      await tick();

      const viewport = screen.getByTestId('viewport');
      expect(viewport).toHaveFocus();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);

      await fireEvent.keyDown(viewport, { key: 'Tab', shiftKey: true });
      await tick();

      expect(button).toHaveFocus();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('keeps timers paused when shift+Tab returns focus inside the viewport', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await tick();

      const close = document.querySelector('[aria-label="close-press"]') as HTMLElement;
      close.focus();
      await tick();
      await fireEvent.keyDown(close, { key: 'F6' });
      await tick();

      const viewport = screen.getByTestId('viewport');
      expect(viewport).toHaveFocus();

      await fireEvent.keyDown(viewport, { key: 'Tab', shiftKey: true });
      await tick();

      expect(close).toHaveFocus();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('keeps the viewport focused when Tab is pressed without shift', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await tick();
      await fireEvent.keyDown(button, { key: 'F6' });
      await tick();

      const viewport = screen.getByTestId('viewport');
      await fireEvent.keyDown(viewport, { key: 'Tab' });
      await tick();

      expect(button).not.toHaveFocus();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('collapses and resumes timers on a touch outside the viewport', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      await fireEvent.click(button);
      await tick();
      await fireEvent.mouseOver(screen.getByTestId('root'));
      await tick();

      const viewport = screen.getByTestId('viewport');
      expect(viewport).toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);

      await fireEvent.pointerDown(document.body, { pointerType: 'touch' });
      await tick();

      expect(viewport).not.toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('stays expanded on a touch inside the viewport', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      await fireEvent.click(button);
      await tick();
      await fireEvent.mouseOver(screen.getByTestId('root'));
      await tick();

      const viewport = screen.getByTestId('viewport');
      await fireEvent.pointerDown(viewport, { pointerType: 'touch' });
      await tick();

      expect(viewport).toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('ignores a mouse pointerdown outside the viewport', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      await fireEvent.click(button);
      await tick();
      await fireEvent.mouseOver(screen.getByTestId('root'));
      await tick();

      await fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      await tick();

      expect(screen.getByTestId('viewport')).toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('resumes timers when the viewport is blurred', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost);

      const button = screen.getByRole('button', { name: 'add' });
      await fireEvent.click(button);
      await tick();
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'F6' });
      await tick();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      button.focus();
      await tick();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('resumes timers when the window regains focus', async () => {
      vi.useFakeTimers();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

      try {
        render(ToastViewportHost);

        const button = screen.getByRole('button', { name: 'add' });
        await fireEvent.click(button);
        await tick();

        expect(screen.queryByTestId('root')).not.toBe(null);
        const blurListener = addEventListenerSpy.mock.calls.find(
          (call) => call[0] === 'blur' && call[2] === true,
        )?.[1] as EventListener | undefined;
        const focusListener = addEventListenerSpy.mock.calls.find(
          (call) => call[0] === 'focus' && call[2] === true,
        )?.[1] as EventListener | undefined;

        expect(blurListener).toBeDefined();
        expect(focusListener).toBeDefined();

        const blurEvent = new FocusEvent('blur');
        Object.defineProperty(blurEvent, 'composedPath', { value: () => [window] });

        const focusEvent = new FocusEvent('focus');
        Object.defineProperty(focusEvent, 'composedPath', { value: () => [window] });

        await vi.advanceTimersByTimeAsync(1000);

        blurListener!(blurEvent);
        await tick();

        await vi.advanceTimersByTimeAsync(5000);
        await tick();
        expect(screen.queryByTestId('root')).not.toBe(null);

        focusListener!(focusEvent);
        await tick();

        await vi.advanceTimersByTimeAsync(3999);
        await tick();
        expect(screen.queryByTestId('root')).not.toBe(null);

        await vi.advanceTimersByTimeAsync(2);
        await tick();
        expect(screen.queryByTestId('root')).toBe(null);
      } finally {
        addEventListenerSpy.mockRestore();
      }
    });

    it('keeps timers paused on mouseleave while the window is blurred', async () => {
      vi.useFakeTimers();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

      try {
        render(ToastViewportHost);

        await fireEvent.click(screen.getByRole('button', { name: 'add' }));
        await tick();

        const root = screen.getByTestId('root');
        const blurListener = addEventListenerSpy.mock.calls.find(
          (call) => call[0] === 'blur' && call[2] === true,
        )?.[1] as EventListener | undefined;

        expect(blurListener).toBeDefined();

        const blurEvent = new FocusEvent('blur');
        Object.defineProperty(blurEvent, 'composedPath', { value: () => [window] });

        await fireEvent.mouseOver(root);
        await tick();
        await vi.advanceTimersByTimeAsync(1000);

        blurListener!(blurEvent);
        await tick();

        await fireEvent.mouseOut(root);
        await tick();
        await vi.advanceTimersByTimeAsync(10000);
        await tick();

        expect(screen.queryByTestId('root')).not.toBe(null);
      } finally {
        addEventListenerSpy.mockRestore();
      }
    });

    it('keeps timers paused on viewport blur while the window is blurred', async () => {
      vi.useFakeTimers();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

      try {
        render(ToastViewportHost);

        const button = screen.getByRole('button', { name: 'add' });
        await fireEvent.click(button);
        await tick();

        const blurListener = addEventListenerSpy.mock.calls.find(
          (call) => call[0] === 'blur' && call[2] === true,
        )?.[1] as EventListener | undefined;

        expect(blurListener).toBeDefined();

        await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'F6' });
        await tick();
        expect(screen.getByTestId('viewport')).toHaveFocus();

        await vi.advanceTimersByTimeAsync(1000);

        const blurEvent = new FocusEvent('blur');
        Object.defineProperty(blurEvent, 'composedPath', { value: () => [window] });

        blurListener!(blurEvent);
        await tick();

        button.focus();
        await tick();

        await vi.advanceTimersByTimeAsync(10000);
        await tick();

        expect(screen.queryByTestId('root')).not.toBe(null);
      } finally {
        addEventListenerSpy.mockRestore();
      }
    });

    it('collapses a deferred mouseleave after a closing toast is removed while blurred', async () => {
      vi.useFakeTimers();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

      try {
        render(ToastViewportHost, { mode: 'with-close-newest' });

        const button = screen.getByRole('button', { name: 'add' });
        await fireEvent.click(button);
        await fireEvent.click(button);
        await tick();

        const viewport = screen.getByTestId('viewport');
        const newestRoot = screen.getAllByTestId('root')[0];
        let finishAnimation!: () => void;
        const animationFinished = new Promise<void>((resolve) => {
          finishAnimation = resolve;
        });

        Object.defineProperty(newestRoot, 'getAnimations', {
          value: () => [{ finished: animationFinished }],
          configurable: true,
        });

        await fireEvent.mouseEnter(viewport);
        await tick();
        expect(viewport).toHaveAttribute('data-expanded');

        await fireEvent.click(screen.getByRole('button', { name: 'close newest' }));
        await tick();
        expect(newestRoot).toHaveAttribute('data-ending-style');

        const blurListener = addEventListenerSpy.mock.calls.find(
          (call) => call[0] === 'blur' && call[2] === true,
        )?.[1] as EventListener | undefined;

        expect(blurListener).toBeDefined();

        const blurEvent = new FocusEvent('blur');
        Object.defineProperty(blurEvent, 'composedPath', { value: () => [window] });

        await fireEvent.mouseLeave(viewport);
        await tick();

        blurListener!(blurEvent);
        await tick();

        await vi.advanceTimersByTimeAsync(20);
        finishAnimation();
        await Promise.resolve();
        await tick();

        expect(screen.queryAllByTestId('root')).toHaveLength(1);
        expect(viewport).not.toHaveAttribute('data-expanded');
      } finally {
        addEventListenerSpy.mockRestore();
        globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
      }
    });
  });

  describe('focus management', () => {
    it('skips toasts animating out when tabbing into the viewport', async () => {
      vi.useFakeTimers();
      const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

      try {
        render(ToastViewportHost);

        const button = screen.getByRole('button', { name: 'add' });
        await fireEvent.click(button); // oldest
        await fireEvent.click(button); // newest
        await tick();

        const roots = screen.getAllByTestId('root');
        const newest = roots[0];
        const survivor = roots[1];

        Object.defineProperty(newest, 'getAnimations', {
          value: () => [{ finished: new Promise<void>(() => {}) }],
          configurable: true,
        });

        const newestCloseButton = document.querySelectorAll(
          '[aria-label="close-press"]',
        )[0] as HTMLElement;
        await fireEvent.click(newestCloseButton);
        await tick();

        await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'F6' });
        await tick();

        const viewport = screen.getByTestId('viewport');
        const guard = document.querySelector('[data-base-ui-focus-guard]') as HTMLElement;
        await fireEvent.focus(guard, { relatedTarget: viewport });
        await tick();

        expect(survivor).toHaveFocus();
        expect(newest).not.toHaveFocus();
      } finally {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
      }
    });

    it('returns focus when no toast can receive focus', async () => {
      vi.useFakeTimers();
      render(ToastViewportHost, { limit: 0 });

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await tick();

      await fireEvent.keyDown(button, { key: 'F6' });
      await tick();

      const viewport = screen.getByTestId('viewport');
      expect(viewport).toHaveFocus();

      const guard = document.querySelector('[data-base-ui-focus-guard]') as HTMLElement;
      await fireEvent.focus(guard, { relatedTarget: viewport });
      await tick();

      expect(button).toHaveFocus();
    });

    it('returns focus to the trigger when every toast is closed', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();

      render(ToastViewportHost, { toastManager: manager, timeout: 0 });

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await tick();

      await fireEvent.keyDown(button, { key: 'F6' });
      await tick();
      const viewport = screen.getByTestId('viewport');
      const guard = document.querySelector('[data-base-ui-focus-guard]') as HTMLElement;
      await fireEvent.focus(guard, { relatedTarget: viewport });
      await tick();

      expect(screen.getByTestId('root')).toHaveFocus();

      manager.close();
      await tick();

      expect(button).toHaveFocus();
    });

    it('moves focus past toasts animating out when one is closed', async () => {
      vi.useFakeTimers();
      const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      const manager = Toast.createToastManager();

      try {
        render(ToastViewportHost, { toastManager: manager, timeout: 0 });

        const button = screen.getByRole('button', { name: 'add' });
        button.focus();

        manager.add({ title: 'oldest' });
        await tick();
        manager.add({ id: 'middle', title: 'middle' });
        await tick();
        manager.add({ id: 'newest', title: 'newest' });
        await tick();

        const [newest, middle, oldest] = screen.getAllByTestId('root');
        expect(middle).toHaveTextContent('middle');

        Object.defineProperty(middle, 'getAnimations', {
          value: () => [{ finished: new Promise<void>(() => {}) }],
          configurable: true,
        });
        Object.defineProperty(newest, 'getAnimations', {
          value: () => [{ finished: new Promise<void>(() => {}) }],
          configurable: true,
        });

        await fireEvent.keyDown(button, { key: 'F6' });
        await tick();
        const viewport = screen.getByTestId('viewport');
        const guard = document.querySelector('[data-base-ui-focus-guard]') as HTMLElement;
        await fireEvent.focus(guard, { relatedTarget: viewport });
        await tick();

        expect(newest).toHaveFocus();

        manager.close('middle');
        manager.close('newest');
        await tick();

        expect(middle).toHaveAttribute('data-ending-style');
        expect(oldest).toHaveFocus();
      } finally {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
      }
    });

    it('leaves focus alone when it is outside the viewport', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();

      render(ToastViewportHost, { toastManager: manager, timeout: 0 });

      const button = screen.getByRole('button', { name: 'add' });
      button.focus();
      await fireEvent.click(button);
      await fireEvent.click(button);
      await tick();

      manager.close();
      await tick();

      expect(button).toHaveFocus();
    });
  });
});
