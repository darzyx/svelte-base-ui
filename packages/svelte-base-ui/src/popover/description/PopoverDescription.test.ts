import { describe, expect, it } from 'vitest';
import { tick } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import { Popover } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PopoverPartWrapper from '../__fixtures__/PopoverPartWrapper.svelte';
import PopoverDescriptionHost from './__fixtures__/PopoverDescriptionHost.svelte';
import PopoverDescriptionV110Host from './__fixtures__/PopoverDescriptionV110Host.svelte';

describe('<Popover.Description />', () => {
  describeConformance(Popover.Description, () => ({
    refInstanceof: window.HTMLParagraphElement,
    wrapper: PopoverPartWrapper,
    wrapperProps: { level: 'popup' },
    skipHydration: true,
  }));

  it('describes the popup element with its id', async () => {
    render(PopoverDescriptionHost);

    const id = document.querySelector('p')?.id;
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', id);
  });

  describe('prop: id', () => {
    it('describes the popup element with a custom id', async () => {
      render(PopoverDescriptionV110Host, { scenario: 'custom-id' });

      expect(screen.getByText('Description')).toHaveAttribute('id', 'custom-description');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', 'custom-description');
    });

    it('keeps the generated id when undefined', async () => {
      render(PopoverDescriptionV110Host, { scenario: 'undefined-id' });

      const description = screen.getByText('Description');
      expect(description.id).not.toBe('');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', description.id);
    });
  });

  describe('prop: render', () => {
    it('describes the popup with the id of the render element', async () => {
      render(PopoverDescriptionV110Host, { scenario: 'render-custom-id' });
      await tick();

      expect(screen.getByText('Description')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', async () => {
      render(PopoverDescriptionV110Host, { scenario: 'render-undefined-id' });
      await tick();

      expect(screen.getByText('Description')).not.toHaveAttribute('id');
      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('with two descriptions', () => {
    it('does not let an older description without an id clear the newer description', async () => {
      const { rerender } = render(PopoverDescriptionV110Host, { scenario: 'two-descriptions' });
      await tick();

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');

      await rerender({ scenario: 'two-descriptions', oldRenderWithoutId: true });
      await tick();
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');
    });

    it('does not let an older description that unmounts clear the newer description', async () => {
      const { rerender } = render(PopoverDescriptionV110Host, { scenario: 'two-descriptions' });
      await tick();

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');

      await rerender({ scenario: 'two-descriptions', withOld: false });
      await tick();
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');
    });
  });
});
