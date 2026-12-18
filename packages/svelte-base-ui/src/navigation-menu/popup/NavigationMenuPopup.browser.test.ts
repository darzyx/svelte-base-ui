import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import rtlUserEvent from '@testing-library/user-event';
import NavMenuSizedPopupHost from './__fixtures__/NavMenuSizedPopupHost.svelte';

function spyOnPopupWidthWrites(popup: HTMLElement) {
  const setPropertySpy = vi.spyOn(popup.style, 'setProperty');

  return () =>
    setPropertySpy.mock.calls
      .filter(([property]) => property === '--popup-width')
      .map(([, value]) => value);
}

describe('<NavigationMenu.Popup /> (browser)', () => {
  describe('size transitions (#6463)', () => {
    it('transitions from the previous panel size when switching items by hover', async () => {
      const screen = await render(NavMenuSizedPopupHost);
      // The safe-polygon lock sets `pointer-events: none` on the list while hovering.
      const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });

      // Move the real browser pointer onto Wide first so a stray pointer left in the
      // 700x400 popup region by an earlier test cannot fire a real mouseleave when
      // the popup shrinks to 300x200.
      await userEvent.hover(screen.getByRole('button', { name: 'Wide' }));

      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
      });
      const popup = screen.getByTestId('popup').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(popup.style.getPropertyValue('--popup-width')).toBe('auto');
      });
      expect(popup.offsetWidth).toBe(700);

      const getPopupWidthWrites = spyOnPopupWidthWrites(popup);

      await user.hover(screen.getByRole('button', { name: 'Narrow' }).element());

      await vi.waitFor(() => {
        expect(screen.getByText('Narrow panel').element()).toBeVisible();
      });
      await vi.waitFor(() => {
        expect(getPopupWidthWrites()).toContain('auto');
      });

      expect(getPopupWidthWrites()[0]).toBe('700px');
    });

    it('transitions from the previous panel size when the controlled value switches', async () => {
      const screen = await render(NavMenuSizedPopupHost, { value: 'wide' });

      const popup = screen.getByTestId('popup').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(popup.style.getPropertyValue('--popup-width')).toBe('auto');
      });
      expect(popup.offsetWidth).toBe(700);

      const getPopupWidthWrites = spyOnPopupWidthWrites(popup);

      await screen.rerender({ value: 'narrow' });

      await vi.waitFor(() => {
        expect(screen.getByText('Narrow panel').element()).toBeVisible();
      });
      await vi.waitFor(() => {
        expect(getPopupWidthWrites()).toContain('auto');
      });

      expect(getPopupWidthWrites()[0]).toBe('700px');
    });

    it('does not start from the closed panel size when reopening a kept-mounted popup', async () => {
      const screen = await render(NavMenuSizedPopupHost, {
        value: 'wide',
        keepMountedPortal: true,
      });

      const popup = screen.getByTestId('popup').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(popup.style.getPropertyValue('--popup-width')).toBe('auto');
      });
      expect(popup.offsetWidth).toBe(700);

      await screen.rerender({ value: null, keepMountedPortal: true });

      await vi.waitFor(() => {
        expect(screen.getByTestId('positioner').element()).not.toBeVisible();
      });

      const getPopupWidthWrites = spyOnPopupWidthWrites(popup);

      await screen.rerender({ value: 'narrow', keepMountedPortal: true });

      await vi.waitFor(() => {
        expect(screen.getByText('Narrow panel').element()).toBeVisible();
      });
      await vi.waitFor(() => {
        expect(getPopupWidthWrites()).toContain('auto');
      });

      expect(getPopupWidthWrites()).not.toContain('700px');
    });
  });
});
