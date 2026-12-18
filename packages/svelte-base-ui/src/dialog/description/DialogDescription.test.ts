import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';
import DialogDescriptionRenderHost from './__fixtures__/DialogDescriptionRenderHost.svelte';

describe('<Dialog.Description />', () => {
  describeConformance(Dialog.Description, () => ({
    refInstanceof: HTMLParagraphElement,
    wrapper: DialogPopupWrapper,
    skipHydration: true,
  }));

  describe('prop: render', () => {
    it('describes the popup with the id of the render element', () => {
      render(DialogDescriptionRenderHost, { scenario: 'render-custom-id' });

      expect(screen.getByText('Description')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', () => {
      render(DialogDescriptionRenderHost, { scenario: 'render-remove-id' });

      expect(screen.getByText('Description')).not.toHaveAttribute('id');
      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('with two descriptions', () => {
    it('does not let an older description without an id clear the newer description', async () => {
      const { rerender } = render(DialogDescriptionRenderHost, { scenario: 'two-descriptions' });

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');

      await rerender({ scenario: 'two-descriptions', oldRenderRemoveId: true });
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');
    });

    it('does not let an older description that unmounts clear the newer description', async () => {
      const { rerender } = render(DialogDescriptionRenderHost, { scenario: 'two-descriptions' });

      const popup = screen.getByRole('dialog');
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');

      await rerender({ scenario: 'two-descriptions', withOld: false });
      expect(popup).toHaveAttribute('aria-describedby', 'new-description');
    });
  });
});
