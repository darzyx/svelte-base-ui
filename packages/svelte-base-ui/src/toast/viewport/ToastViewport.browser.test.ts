import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { Toast } from '../index.js';
import ToastViewportHost from '../__fixtures__/ToastViewportHost.svelte';
import ToastViewportV110Host from '../__fixtures__/ToastViewportV110Host.svelte';

describe('<Toast.Viewport /> browser', () => {
  it('sets the measured frontmost toast height CSS variable', async () => {
    const screen = await render(ToastViewportHost);

    await userEvent.click(screen.getByRole('button', { name: 'add' }));

    await expect
      .poll(() =>
        screen.getByTestId('viewport').element().style.getPropertyValue('--toast-frontmost-height'),
      )
      .not.toBe('');
  });

  describe('closing a toast with the pointer', () => {
    it('returns focus to the previously focused element', async () => {
      const screen = await render(ToastViewportHost, { timeout: 0 });

      const addButton = screen.getByRole('button', { name: 'add' });
      await userEvent.click(addButton);
      await userEvent.click(addButton);
      await userEvent.click(addButton);
      // macOS WebKit does not focus native buttons on pointer click.
      (addButton.element() as HTMLElement).focus();
      expect(screen.getByTestId('root').all()).toHaveLength(3);

      for (let remaining = 3; remaining > 0; remaining -= 1) {
        await userEvent.click(screen.getByLabelText('close-press').first());
        await expect.element(addButton).toHaveFocus();
      }
    });

    it('returns focus to the element focused before the toast was first pressed', async () => {
      const screen = await render(ToastViewportHost, { timeout: 0 });

      const addButton = screen.getByRole('button', { name: 'add' });
      await userEvent.click(addButton);
      (addButton.element() as HTMLElement).focus();

      // Pressing the toast text moves focus into the toast; the close button is pressed next.
      await userEvent.click(screen.getByTestId('title'));
      await expect.element(screen.getByTestId('root')).toHaveFocus();
      // Remembering the origin must not render the F6 focus guards.
      expect(document.querySelectorAll('[data-base-ui-focus-guard]')).toHaveLength(0);

      await userEvent.click(screen.getByLabelText('close-press'));

      await expect.element(addButton).toHaveFocus();
    });

    it('keeps focus in a pressed toast while another toast closes', async () => {
      const manager = Toast.createToastManager();
      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list-with-origin',
        manager,
        timeout: 0,
      });

      manager.add({ id: 'a', title: 'a' });
      manager.add({ id: 'b', title: 'b' });

      const origin = screen.getByRole('button', { name: 'origin' });
      await userEvent.click(origin);
      (origin.element() as HTMLElement).focus();
      await userEvent.click(screen.getByTestId('a-title'));
      await expect.element(screen.getByTestId('a')).toHaveFocus();

      manager.close('b');
      await expect.element(screen.getByTestId('a')).toHaveFocus();

      manager.close('a');
      await expect.element(origin).toHaveFocus();
    });

    it('returns focus to the previously focused element when all toasts close', async () => {
      const manager = Toast.createToastManager();
      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list-with-origin',
        manager,
        timeout: 0,
      });

      manager.add({ id: 'a', title: 'a' });
      manager.add({ id: 'b', title: 'b' });

      const origin = screen.getByRole('button', { name: 'origin' });
      await userEvent.click(origin);
      (origin.element() as HTMLElement).focus();
      await userEvent.click(screen.getByTestId('a-title'));
      await expect.element(screen.getByTestId('a')).toHaveFocus();

      manager.close();
      await expect.element(origin).toHaveFocus();
    });

    it('returns focus to the F6 origin when a toast reached with F6 is closed with the pointer', async () => {
      const screen = await render(ToastViewportHost, { timeout: 0 });

      const addButton = screen.getByRole('button', { name: 'add' });
      await userEvent.click(addButton);
      (addButton.element() as HTMLElement).focus();

      await userEvent.keyboard('{F6}{Tab}');
      await expect.element(screen.getByTestId('root')).toHaveFocus();

      await userEvent.click(screen.getByLabelText('close-press'));

      await expect.element(addButton).toHaveFocus();
    });
  });

  describe('real browser input', () => {
    it('returns focus to the origin when onClose adds an unmounted replacement toast', async () => {
      const manager = Toast.createToastManager();
      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list-with-origin',
        manager,
        timeout: 0,
      });

      const origin = screen.getByRole('button', { name: 'origin' });
      manager.add({
        id: 'first',
        title: 'first',
        onClose: () => manager.add({ id: 'replacement', title: 'replacement' }),
      });
      (origin.element() as HTMLElement).focus();

      await userEvent.keyboard('{F6}{Tab}');
      await expect.element(screen.getByTestId('first')).toHaveFocus();

      await userEvent.keyboard('{Escape}');
      await expect.element(screen.getByTestId('replacement')).toBeInTheDocument();
      await expect.element(screen.getByTestId('first')).not.toBeInTheDocument();
      await expect.element(origin).toHaveFocus();
    });

    it.each([
      {
        name: 'hidden',
        disable: (element: HTMLButtonElement) => {
          element.hidden = true;
        },
      },
      {
        name: 'disabled',
        disable: (element: HTMLButtonElement) => {
          element.disabled = true;
        },
      },
      {
        name: 'inert',
        disable: (element: HTMLButtonElement) => {
          element.inert = true;
        },
      },
    ])('leaves F6 to the browser when its origin becomes $name', async ({ disable }) => {
      const manager = Toast.createToastManager();
      const screen = await render(ToastViewportV110Host, {
        mode: 'manager-origin',
        manager,
      });

      const origin = screen.getByRole('button', { name: 'origin' }).element() as HTMLButtonElement;
      manager.add({ title: 'title' });
      origin.focus();

      await userEvent.keyboard('{F6}');
      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      await expect.element(screen.getByTestId('viewport')).toHaveFocus();
      disable(origin);

      const event = new KeyboardEvent('keydown', { key: 'F6', bubbles: true, cancelable: true });
      expect(viewport.dispatchEvent(event)).toBe(true);
    });

    it('keeps timers paused when a hovered toast is clicked while nothing had focus', async ({
      onTestFinished,
    }) => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });
      const manager = Toast.createToastManager();

      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list',
        manager,
        timeout: 300,
      });

      manager.add({ id: 'toast', title: 'title' });
      await expect.element(screen.getByTestId('toast')).toBeInTheDocument();
      expect(document.activeElement).toBe(document.body);

      await userEvent.click(screen.getByTestId('toast-title'));
      await expect.element(screen.getByTestId('toast')).toHaveFocus();

      await vi.advanceTimersByTimeAsync(600);

      await expect.element(screen.getByTestId('toast')).toBeInTheDocument();
    });

    it('moves focus to a visible toast when the next one was limited', async () => {
      const manager = Toast.createToastManager();

      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list',
        manager,
        limit: 2,
        timeout: 0,
      });

      manager.add({ id: 'oldest', title: 'oldest' });
      manager.add({ id: 'middle', title: 'middle' });
      manager.add({ id: 'newest', title: 'newest' });

      await expect.element(screen.getByTestId('middle')).toBeInTheDocument();
      const middle = screen.getByTestId('middle').element() as HTMLElement;
      await expect.element(screen.getByTestId('oldest')).toHaveAttribute('inert');

      await userEvent.keyboard('{F6}');
      await expect.element(screen.getByTestId('viewport')).toHaveFocus();

      middle.focus();
      await expect.element(screen.getByTestId('middle')).toHaveFocus();
      expect(middle.matches(':focus-visible')).toBe(true);

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => screen.getByTestId('middle').query()).toBe(null);

      await expect.element(screen.getByTestId('newest')).toHaveFocus();
    });

    it('moves focus to a toast that stays open when onClose closes another', async () => {
      const manager = Toast.createToastManager();

      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list',
        manager,
        timeout: 0,
      });

      manager.add({ id: 'oldest', title: 'oldest' });
      manager.add({
        id: 'middle',
        title: 'middle',
        onClose: () => manager.close('oldest'),
      });
      manager.add({ id: 'newest', title: 'newest' });

      await expect.element(screen.getByTestId('middle')).toBeInTheDocument();
      const middle = screen.getByTestId('middle').element() as HTMLElement;

      await userEvent.keyboard('{F6}');
      middle.focus();
      expect(middle.matches(':focus-visible')).toBe(true);

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => screen.getByTestId('middle').query()).toBe(null);
      await expect.poll(() => screen.getByTestId('oldest').query()).toBe(null);

      await expect.element(screen.getByTestId('newest')).toHaveFocus();
    });

    it('moves focus to the next toast when the closed toast adds one in onClose', async () => {
      const manager = Toast.createToastManager();

      const screen = await render(ToastViewportV110Host, {
        mode: 'id-list',
        manager,
        timeout: 0,
      });

      manager.add({ id: 'oldest', title: 'oldest' });
      manager.add({
        id: 'middle',
        title: 'middle',
        onClose: () => manager.add({ id: 'added', title: 'added' }),
      });
      manager.add({ id: 'newest', title: 'newest' });

      await expect.element(screen.getByTestId('middle')).toBeInTheDocument();
      const middle = screen.getByTestId('middle').element() as HTMLElement;

      await userEvent.keyboard('{F6}');
      middle.focus();
      expect(middle.matches(':focus-visible')).toBe(true);

      await userEvent.keyboard('{Escape}');
      await expect.poll(() => screen.getByTestId('middle').query()).toBe(null);

      await expect.element(screen.getByTestId('added')).toBeInTheDocument();
      await expect.element(screen.getByTestId('oldest')).toHaveFocus();
    });
  });
});
