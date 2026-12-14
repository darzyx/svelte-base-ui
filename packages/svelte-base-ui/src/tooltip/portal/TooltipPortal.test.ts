import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Tooltip } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TooltipPortalHost from './__fixtures__/TooltipPortalHost.svelte';

describe('<Tooltip.Portal />', () => {
  describeConformance(Tooltip.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: TooltipPortalHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  describe('prop: keepMounted', () => {
    it('renders the closed popup as hidden instead of unmounting it', () => {
      render(TooltipPortalHost, { mode: 'closed', keepMounted: true });

      const popup = screen.getByTestId('popup');
      expect(popup).toBeInTheDocument();
      expect(popup.closest('[hidden]')).not.toBeNull();
    });

    it('unmounts the closed popup by default', () => {
      render(TooltipPortalHost, { mode: 'closed' });

      expect(screen.queryByTestId('popup')).toBe(null);
    });
  });
});
