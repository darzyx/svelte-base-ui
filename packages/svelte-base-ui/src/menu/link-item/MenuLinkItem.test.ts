import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.LinkItem />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.LinkItem, () => ({
    refInstanceof: window.HTMLAnchorElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describe('rendering links', () => {
    it('activates with Enter and Space', async () => {
      const user = userEvent.setup();
      render(MenuPartsHost, { props: { scenario: 'link-item-open-router' } });

      const [link1, link2] = screen.getAllByRole('menuitem');
      const locationDisplay = screen.getByTestId('location');

      expect(screen.getByText(/page one/i)).not.toBeNull();
      expect(locationDisplay).toHaveTextContent('/');

      link2.focus();
      await tick();
      await waitFor(() => expect(link2).toHaveFocus());

      await user.keyboard('{Enter}');
      expect(locationDisplay).toHaveTextContent('/two');
      expect(screen.getByText(/page two/i)).not.toBeNull();

      link1.focus();
      await tick();
      await waitFor(() => expect(link1).toHaveFocus());

      await user.keyboard('{Enter}');
      expect(locationDisplay).toHaveTextContent('/');
      expect(screen.getByText(/page one/i)).not.toBeNull();

      link2.focus();
      await tick();
      await waitFor(() => expect(link2).toHaveFocus());

      await user.keyboard(' ');
      expect(locationDisplay).toHaveTextContent('/two');
      expect(screen.getByText(/page two/i)).not.toBeNull();

      link1.focus();
      await tick();
      await waitFor(() => expect(link1).toHaveFocus());

      await user.keyboard(' ');
      expect(locationDisplay).toHaveTextContent('/');
      expect(screen.getByText(/page one/i)).not.toBeNull();
    });

    it('does not navigate when Space is pressed during an active typeahead session', async () => {
      const user = userEvent.setup();
      render(MenuPartsHost, { props: { scenario: 'link-item-typeahead-space' } });

      const [link1, link2] = screen.getAllByRole('menuitem');
      const locationDisplay = screen.getByTestId('location');

      link1.focus();
      await tick();
      await waitFor(() => expect(link1).toHaveFocus());

      await user.keyboard('Item T');
      await waitFor(() => expect(link2).toHaveFocus());
      expect(locationDisplay).toHaveTextContent('/');

      await user.keyboard(' ');
      expect(locationDisplay).toHaveTextContent('/');
    });
  });
});
