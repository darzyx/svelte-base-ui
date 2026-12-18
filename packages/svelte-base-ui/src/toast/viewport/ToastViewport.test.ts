import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastViewportHost from '../__fixtures__/ToastViewportHost.svelte';
import ToastViewportV110Host from '../__fixtures__/ToastViewportV110Host.svelte';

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
    const liveWindowListeners = (type: string) =>
      addWindowListener.mock.calls.filter((call) => call[0] === type).length -
      removeWindowListener.mock.calls.filter((call) => call[0] === type).length;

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
      expect(liveWindowListeners('blur')).toBe(1);
      expect(liveWindowListeners('focus')).toBe(1);
      expect(
        addDocumentListener.mock.calls.filter(([type]) => type === 'pointerdown'),
      ).toHaveLength(1);

      iframeWindow.dispatchEvent(new iframeGlobal.KeyboardEvent('keydown', { key: 'F6' }));
      await tick();
      expect(iframeDocument.activeElement).toBe(
        iframeDocument.querySelector('[data-testid="alternate-viewport"]'),
      );

      await user.click(close);
      await waitFor(() => expect(iframeDocument.querySelector('[data-testid="root"]')).toBe(null));
      expect(removeWindowListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(
        1,
      );
      // Window focus tracking stays attached while the viewport is empty.
      expect(liveWindowListeners('blur')).toBe(1);
      expect(liveWindowListeners('focus')).toBe(1);
      expect(
        removeDocumentListener.mock.calls.filter(([type]) => type === 'pointerdown'),
      ).toHaveLength(1);

      await user.click(add);
      await waitFor(() =>
        expect(iframeDocument.querySelector('[data-testid="root"]')).not.toBe(null),
      );
      expect(addWindowListener.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(2);
      expect(liveWindowListeners('blur')).toBe(1);
      expect(liveWindowListeners('focus')).toBe(1);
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

  it('returns focus to previous element when F6 is pressed from inside the viewport', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });

    await user.click(button);
    await tick();
    await user.keyboard('{F6}');
    await user.tab();
    await tick();
    expect(screen.getByTestId('root')).toHaveFocus();

    await user.keyboard('{F6}');
    await tick();

    expect(button).toHaveFocus();
  });

  it('keeps focus where the viewport moves it on F6 and returns it to the F6 origin', async () => {
    const manager = Toast.createToastManager();
    const otherManager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, {
      mode: 'f6-redirect-inside',
      manager,
      otherManager,
    });

    manager.add({ title: 'title' });
    otherManager.add({ title: 'other' });
    await tick();

    const origin = screen.getByRole('button', { name: 'origin' });
    origin.focus();
    await tick();

    await user.keyboard('{F6}');
    await tick();
    expect(screen.getAllByTestId('root')[0]).toHaveFocus();

    await user.tab({ shift: true });
    await tick();

    expect(origin).toHaveFocus();
  });

  it('returns focus to the F6 origin when focusing the viewport closes the last toast', async () => {
    const manager = Toast.createToastManager();
    const otherManager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, {
      mode: 'f6-close-on-focus',
      manager,
      otherManager,
    });

    manager.add({ title: 'title' });
    otherManager.add({ title: 'other' });
    await tick();

    const origin = screen.getByRole('button', { name: 'origin' });
    origin.focus();
    await tick();

    await user.keyboard('{F6}');
    await tick();

    expect(origin).toHaveFocus();
  });

  it('does not restore focus on an F6 press prevented by the consumer', async () => {
    const user = userEvent.setup();
    render(ToastViewportV110Host, { mode: 'f6-prevent-keydown' });

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();
    await user.keyboard('{F6}');
    await tick();
    const viewport = screen.getByTestId('viewport');
    expect(viewport).toHaveFocus();

    await user.keyboard('{F6}');
    await tick();

    expect(viewport).toHaveFocus();
  });

  it('leaves F6 to the browser when the viewport was entered without F6', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    const root = screen.getByTestId('root');
    root.focus();
    await tick();

    expect(await fireEvent.keyDown(root, { key: 'F6' })).toBe(true);
    expect(root).toHaveFocus();
  });

  it('leaves F6 to the browser when the viewport was entered without F6 after an earlier F6 visit', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    await tick();

    await user.keyboard('{F6}');
    await tick();
    expect(screen.getByTestId('viewport')).toHaveFocus();
    await user.tab({ shift: true });
    await tick();
    expect(button).toHaveFocus();

    const root = screen.getByTestId('root');
    root.focus();
    await tick();

    expect(await fireEvent.keyDown(root, { key: 'F6' })).toBe(true);
    expect(root).toHaveFocus();
  });

  it('leaves F6 to the browser when the element focused before F6 was removed', async () => {
    const manager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, { mode: 'portal-manager', manager });

    manager.add({ title: 'title' });
    await tick();

    const origin = document.createElement('button');
    document.body.appendChild(origin);
    onTestFinished(() => origin.remove());
    origin.focus();

    await user.keyboard('{F6}');
    await tick();
    expect(screen.getByTestId('viewport')).toHaveFocus();
    origin.remove();

    expect(await fireEvent.keyDown(screen.getByTestId('viewport'), { key: 'F6' })).toBe(true);
    expect(screen.getByTestId('viewport')).toHaveFocus();
  });

  it('ignores F6 while the viewport is empty', async () => {
    render(ToastViewportV110Host, { mode: 'empty-with-page' });

    const button = screen.getByRole('button', { name: 'page' });
    button.focus();

    expect(await fireEvent.keyDown(button, { key: 'F6' })).toBe(true);
    expect(button).toHaveFocus();
  });

  it.each([
    { name: 'with an F6 origin', enterWithF6: true },
    { name: 'without an F6 origin', enterWithF6: false },
  ])('handles F6 in the focused viewport $name before other providers', async ({ enterWithF6 }) => {
    const firstManager = Toast.createToastManager();
    const secondManager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, {
      mode: 'two-providers',
      manager: firstManager,
      otherManager: secondManager,
    });

    const origin = screen.getByRole('button', { name: 'origin' });
    firstManager.add({ title: 'first' });
    await tick();
    secondManager.add({ title: 'second' });
    origin.focus();
    await tick();

    const firstViewport = screen.getByTestId('first-viewport');
    if (enterWithF6) {
      await user.keyboard('{F6}');
    } else {
      firstViewport.focus();
    }
    await tick();
    expect(firstViewport).toHaveFocus();

    expect(await fireEvent.keyDown(firstViewport, { key: 'F6' })).toBe(!enterWithF6);
    expect(enterWithF6 ? origin : firstViewport).toHaveFocus();
  });

  it('returns focus to the body on F6 when nothing had focus before entering', async () => {
    const manager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, { mode: 'portal-manager', manager });

    manager.add({ title: 'title' });
    await tick();
    expect(document.activeElement).toBe(document.body);

    await user.keyboard('{F6}');
    await user.tab();
    await tick();
    expect(screen.getByTestId('root')).toHaveFocus();

    await user.keyboard('{F6}');
    await tick();

    expect(document.activeElement).toBe(document.body);
  });

  it('leaves shift+Tab to the browser on a viewport focused without F6 after an earlier F6 visit', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    await tick();

    await user.keyboard('{F6}');
    await user.tab({ shift: true });
    await tick();
    expect(button).toHaveFocus();

    const viewport = screen.getByTestId('viewport');
    viewport.focus();
    await tick();

    expect(await fireEvent.keyDown(viewport, { key: 'Tab', shiftKey: true })).toBe(true);
  });

  it.each([
    { name: 'F6', exit: (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{F6}') },
    {
      name: 'shift+Tab',
      exit: (user: ReturnType<typeof userEvent.setup>) => user.tab({ shift: true }),
    },
  ])('returns focus to the page on $name after F6 with two providers', async ({ exit }) => {
    const firstManager = Toast.createToastManager();
    const secondManager = Toast.createToastManager();
    const user = userEvent.setup();
    render(ToastViewportV110Host, {
      mode: 'two-providers-page-after',
      manager: firstManager,
      otherManager: secondManager,
    });

    firstManager.add({ title: 'first' });
    secondManager.add({ title: 'second' });
    await tick();

    const button = screen.getByRole('button', { name: 'page' });
    button.focus();
    await tick();

    await user.keyboard('{F6}');
    await tick();
    expect([screen.getByTestId('first-viewport'), screen.getByTestId('second-viewport')]).toContain(
      document.activeElement,
    );

    await exit(user);
    await tick();

    expect(button).toHaveFocus();
  });

  it('collapses when the pointer moves away after the hovered toast was closed', async () => {
    const user = userEvent.setup();
    render(ToastViewportHost);

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    await user.click(button);
    const [hoveredRoot] = await screen.findAllByTestId('root');
    const viewport = screen.getByTestId('viewport');

    await fireEvent.mouseOver(hoveredRoot);
    await tick();
    expect(viewport).toHaveAttribute('data-expanded');

    await fireEvent.click(within(hoveredRoot).getByRole('button', { name: 'close-press' }));
    await waitFor(() => expect(screen.getAllByTestId('root')).toHaveLength(1));

    // The closed toast was under the pointer, so no `mouseout` reaches the viewport. The next
    // pointer movement only produces a `mouseover` on whatever is now under the pointer.
    await fireEvent.mouseOver(document.body);
    await tick();
    expect(viewport).not.toHaveAttribute('data-expanded');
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

    it('runs timers when onFocus redirects focus outside the viewport', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'redirect-focus-outside', manager });

      const origin = screen.getByRole('button', { name: 'origin' });
      manager.add({ title: 'title' });
      origin.focus();
      await tick();

      expect(origin).toHaveFocus();
      expect(screen.getByTestId('root')).toBeInTheDocument();

      await fireEvent.keyDown(origin, { key: 'F6' });
      await tick();

      expect(origin).toHaveFocus();
      expect(screen.getByTestId('viewport')).not.toHaveAttribute('data-expanded');
      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBeInTheDocument();
    });

    it('runs new toast timers after onFocus closes the last toast', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'close-on-focus-single', manager });

      const origin = screen.getByRole('button', { name: 'origin' });
      manager.add({ title: 'first' });
      origin.focus();
      await tick();

      await fireEvent.keyDown(origin, { key: 'F6' });
      await vi.advanceTimersByTimeAsync(100);
      await tick();
      expect(origin).toHaveFocus();
      expect(screen.queryByTestId('root')).not.toBeInTheDocument();

      manager.add({ title: 'second' });
      await tick();
      const viewport = screen.getByTestId('viewport');
      expect(viewport).not.toHaveAttribute('data-expanded');
      await fireEvent.mouseEnter(viewport);
      await tick();
      expect(viewport).toHaveAttribute('data-expanded');
      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.getByTestId('root')).toBeInTheDocument();

      await fireEvent.mouseLeave(viewport);
      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.queryByTestId('root')).not.toBeInTheDocument();
    });

    it('keeps a toast added while the window is blurred paused until the window regains focus', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'portal-manager', manager });

      const dispatchWindowEvent = (type: 'blur' | 'focus') => {
        const event = new FocusEvent(type);
        Object.defineProperty(event, 'composedPath', { value: () => [window] });
        window.dispatchEvent(event);
      };

      dispatchWindowEvent('blur');
      manager.add({ title: 'title' });
      await tick();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.getByTestId('root')).toBeInTheDocument();

      dispatchWindowEvent('focus');
      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('keeps timers paused when the window blurs again before its focus settles', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'portal-manager', manager });

      const dispatchWindowEvent = (type: 'blur' | 'focus') => {
        const event = new FocusEvent(type);
        Object.defineProperty(event, 'composedPath', { value: () => [window] });
        window.dispatchEvent(event);
      };

      manager.add({ title: 'title' });
      await tick();
      dispatchWindowEvent('blur');
      dispatchWindowEvent('focus');
      dispatchWindowEvent('blur');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();
      expect(screen.getByTestId('root')).toBeInTheDocument();

      dispatchWindowEvent('focus');
      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('runs the timer of a toast added after the window regained focus while empty', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'portal-manager', manager });

      const dispatchWindowEvent = (type: 'blur' | 'focus') => {
        const event = new FocusEvent(type);
        Object.defineProperty(event, 'composedPath', { value: () => [window] });
        window.dispatchEvent(event);
      };

      manager.add({ id: 'manual', title: 'manual', timeout: 0 });
      await tick();
      dispatchWindowEvent('blur');
      manager.close('manual');
      await vi.advanceTimersByTimeAsync(100);
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);

      dispatchWindowEvent('focus');
      await vi.advanceTimersByTimeAsync(1);
      manager.add({ title: 'title' });
      await tick();
      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('runs the timer of a toast added by a window focus listener after the window blurred while empty', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'empty-with-page', manager });

      const dispatchWindowEvent = (type: 'blur' | 'focus') => {
        const event = new FocusEvent(type);
        Object.defineProperty(event, 'composedPath', { value: () => [window] });
        window.dispatchEvent(event);
      };

      dispatchWindowEvent('blur');
      const addToast = () => manager.add({ title: 'title' });
      window.addEventListener('focus', addToast);
      onTestFinished(() => window.removeEventListener('focus', addToast));

      dispatchWindowEvent('focus');
      await tick();
      expect(screen.getByTestId('root')).toBeInTheDocument();

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('keeps timers paused on F6 after the outer focus guard returned focus to the page', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'manager-origin', manager });

      manager.add({ title: 'title' });
      await tick();

      const origin = screen.getByRole('button', { name: 'origin' });
      const viewport = screen.getByTestId('viewport');

      origin.focus();
      await fireEvent.keyDown(origin, { key: 'F6' });
      await tick();
      expect(viewport).toHaveFocus();

      origin.focus();
      await tick();
      const outerGuard = viewport.previousElementSibling as HTMLElement;
      outerGuard.focus();
      await tick();
      expect(origin).toHaveFocus();

      await fireEvent.keyDown(origin, { key: 'F6' });
      await tick();
      expect(viewport).toHaveFocus();
      expect(viewport).toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).not.toBe(null);
    });

    it('resumes timers after tabbing past the last toast when the F6 origin was disabled', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();
      render(ToastViewportV110Host, { mode: 'manager-origin-other', manager });

      manager.add({ title: 'title' });
      await tick();

      const origin = screen.getByRole<HTMLButtonElement>('button', { name: 'origin' });
      const viewport = screen.getByTestId('viewport');

      origin.focus();
      await fireEvent.keyDown(origin, { key: 'F6' });
      await tick();
      expect(viewport).toHaveAttribute('data-expanded');

      screen.getByTestId('root').focus();
      origin.disabled = true;
      const trailingGuard = viewport.lastElementChild as HTMLElement;
      trailingGuard.focus();
      await tick();

      screen.getByRole('button', { name: 'other' }).focus();
      await tick();
      expect(viewport).not.toHaveAttribute('data-expanded');

      await vi.advanceTimersByTimeAsync(5001);
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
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
