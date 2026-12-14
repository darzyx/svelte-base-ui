import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToolbarRootUpstreamHost from './__fixtures__/ToolbarRootUpstreamHost.svelte';

describe('<Toolbar.Root />', () => {
  describeConformance(Toolbar.Root, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  describe('ARIA attributes', () => {
    it('has role="toolbar"', () => {
      const { container } = render(Toolbar.Root);

      expect(container.firstElementChild as HTMLElement).toHaveAttribute('role', 'toolbar');
    });
  });

  describe('context', () => {
    it('allows optional consumers both outside and inside a toolbar', () => {
      render(ToolbarRootUpstreamHost, { scenario: 'context' });

      expect(screen.getByText('outside')).toBeVisible();
      expect(screen.getByText('vertical')).toBeVisible();
    });
  });

  describe('prop: disabled', () => {
    it('disables all toolbar items except links', () => {
      render(ToolbarRootUpstreamHost, { scenario: 'disabled-all' });

      [...screen.getAllByRole('button'), ...screen.getAllByRole('textbox')].forEach(
        (toolbarItem) => {
          expect(toolbarItem).toHaveAttribute('aria-disabled', 'true');
          expect(toolbarItem).toHaveAttribute('data-disabled');
        },
      );

      expect(screen.getByRole('group')).toHaveAttribute('data-disabled');

      screen.getAllByText('Link').forEach((link) => {
        expect(link).not.toHaveAttribute('data-disabled');
        expect(link).not.toHaveAttribute('aria-disabled');
      });
    });
  });
});
