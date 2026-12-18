import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';
import DialogTitleRenderHost from './__fixtures__/DialogTitleRenderHost.svelte';

describe('<Dialog.Title />', () => {
  describeConformance(Dialog.Title, () => ({
    refInstanceof: HTMLHeadingElement,
    wrapper: DialogPopupWrapper,
    skipHydration: true,
  }));

  describe('prop: render', () => {
    it('labels the popup with the id of the render element', () => {
      render(DialogTitleRenderHost, { scenario: 'render-custom-id' });

      expect(screen.getByRole('heading')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', () => {
      render(DialogTitleRenderHost, { scenario: 'render-remove-id' });

      expect(screen.getByRole('heading')).not.toHaveAttribute('id');
      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
    });
  });

  describe('with two titles', () => {
    it('does not let an older title without an id clear the newer title', async () => {
      const { rerender } = render(DialogTitleRenderHost, { scenario: 'two-titles' });

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');

      await rerender({ scenario: 'two-titles', oldRenderRemoveId: true });
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');
    });

    it('does not let an older title that unmounts clear the newer title', async () => {
      const { rerender } = render(DialogTitleRenderHost, { scenario: 'two-titles' });

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');

      await rerender({ scenario: 'two-titles', withOld: false });
      expect(popup).toHaveAttribute('aria-labelledby', 'new-title');
    });
  });
});
