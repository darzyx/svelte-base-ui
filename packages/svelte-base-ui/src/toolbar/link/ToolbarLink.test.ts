import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToolbarLinkUpstreamHost from './__fixtures__/ToolbarLinkUpstreamHost.svelte';

describe('<Toolbar.Link />', () => {
  describeConformance(Toolbar.Link, () => ({
    wrapper: Toolbar.Root,
    refInstanceof: window.HTMLAnchorElement,
    renderTag: 'a',
  }));

  describe('ARIA attributes', () => {
    it('renders an anchor', () => {
      render(ToolbarLinkUpstreamHost);

      expect(screen.getByTestId('link')).toBe(screen.getByRole('link'));
    });
  });
});
