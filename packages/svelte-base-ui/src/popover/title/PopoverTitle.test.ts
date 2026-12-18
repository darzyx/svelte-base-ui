import { describe, expect, it } from 'vitest';
import { tick } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverTitleHost from './__fixtures__/PopoverTitleHost.svelte';
import PopoverTitleV110Host from './__fixtures__/PopoverTitleV110Host.svelte';

describe('<Popover.Title />', () => {
  describeConformance(Popover.Title, () => ({
    refInstanceof: window.HTMLHeadingElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    skipHydration: true,
  }));

  it('labels the popup element with its id', async () => {
    render(PopoverTitleHost);

    const id = document.querySelector('h2')?.id;
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', id);
  });

  describe('prop: id', () => {
    it('labels the popup element with a custom id', async () => {
      render(PopoverTitleV110Host, { scenario: 'custom-id' });

      expect(screen.getByRole('heading')).toHaveAttribute('id', 'custom-title');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'custom-title');
    });

    it('keeps the generated id when undefined', async () => {
      render(PopoverTitleV110Host, { scenario: 'undefined-id' });

      const title = screen.getByRole('heading');
      expect(title.id).not.toBe('');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', title.id);
    });
  });

  describe('prop: render', () => {
    it('labels the popup with the id of the render element', async () => {
      render(PopoverTitleV110Host, { scenario: 'render-custom-id' });
      await tick();

      expect(screen.getByRole('heading')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', async () => {
      render(PopoverTitleV110Host, { scenario: 'render-undefined-id' });
      await tick();

      expect(screen.getByRole('heading')).not.toHaveAttribute('id');
      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
    });
  });

  describe('with two titles', () => {
    it('does not let an older title without an id clear the newer title', async () => {
      const { rerender } = render(PopoverTitleV110Host, { scenario: 'two-titles' });
      await tick();

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');

      await rerender({ scenario: 'two-titles', oldRenderWithoutId: true });
      await tick();
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');
    });

    it('does not let an older title that unmounts clear the newer title', async () => {
      const { rerender } = render(PopoverTitleV110Host, { scenario: 'two-titles' });
      await tick();

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');

      await rerender({ scenario: 'two-titles', withOld: false });
      await tick();
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');
    });
  });
});
