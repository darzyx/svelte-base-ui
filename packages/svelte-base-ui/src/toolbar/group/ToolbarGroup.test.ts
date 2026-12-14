import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToolbarGroupUpstreamHost from './__fixtures__/ToolbarGroupUpstreamHost.svelte';

describe('<Toolbar.Group />', () => {
  describeConformance(Toolbar.Group, () => ({
    wrapper: Toolbar.Root,
    refInstanceof: window.HTMLDivElement,
  }));

  describe('ARIA attributes', () => {
    it('renders a group', () => {
      render(ToolbarGroupUpstreamHost, { scenario: 'basic' });

      expect(screen.getByTestId('group')).toBe(screen.getByRole('group'));
    });
  });

  describe('prop: disabled', () => {
    it('disables all toolbar items except links in the group', () => {
      render(ToolbarGroupUpstreamHost, { scenario: 'disabled' });

      [screen.getByRole('button'), screen.getByRole('textbox')].forEach((toolbarItem) => {
        expect(toolbarItem).toHaveAttribute('aria-disabled', 'true');
        expect(toolbarItem).toHaveAttribute('data-disabled');
      });

      expect(screen.getByText('Link')).not.toHaveAttribute('data-disabled');
      expect(screen.getByText('Link')).not.toHaveAttribute('aria-disabled');
    });
  });
});
