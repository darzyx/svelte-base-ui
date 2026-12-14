import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

describe('<NavigationMenu.Link />', () => {
  describeConformance(NavigationMenu.Link, () => ({
    refInstanceof: window.HTMLAnchorElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'list' },
  }));

  describe('prop: closeOnClick', () => {
    it('closes the menu when clicking a link when true', async () => {
      const user = userEvent.setup();
      render(NavMenuPartsHost, { scenario: 'link-close-on-click', closeOnClick: true });

      const trigger = screen.getByTestId('trigger-1');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.queryByTestId('popup-1')).not.toBe(null);
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      const link = screen.getByRole('link', { name: 'Link 1' });
      await user.click(link);

      await waitFor(() => expect(screen.queryByTestId('popup-1')).toBe(null));
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('does not close the menu when clicking a link when false', async () => {
      const user = userEvent.setup();
      render(NavMenuPartsHost, { scenario: 'link-close-on-click', closeOnClick: false });

      const trigger = screen.getByTestId('trigger-1');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.queryByTestId('popup-1')).not.toBe(null);
      });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      const link = screen.getByRole('link', { name: 'Link 1' });
      await user.click(link);

      await waitFor(() => expect(screen.queryByTestId('popup-1')).not.toBe(null));
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('prop: active', () => {
    it('when `true`, renders with aria-current="page"', () => {
      render(NavMenuPartsHost, { scenario: 'link-active', active: true });
      expect(screen.getByRole('link', { name: 'active' })).toHaveAttribute('aria-current', 'page');
    });

    it('when `false`, does not render with aria-current="page"', () => {
      render(NavMenuPartsHost, { scenario: 'link-active', active: false });
      expect(screen.getByRole('link', { name: 'inactive' })).not.toHaveAttribute('aria-current');
    });
  });

  it('keeps the menu open when a link loses focus without a related target', async () => {
    const user = userEvent.setup();
    render(NavMenuPartsHost, { scenario: 'link-blur-null' });

    const trigger = screen.getByRole('button', { name: 'Item 1' });
    await user.click(trigger);

    const link = await screen.findByRole('link', { name: 'Link 1' });
    await fireEvent.focus(link);
    await fireEvent.blur(link, { relatedTarget: null });

    expect(screen.getByRole('link', { name: 'Link 1' })).not.toBe(null);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });
});
