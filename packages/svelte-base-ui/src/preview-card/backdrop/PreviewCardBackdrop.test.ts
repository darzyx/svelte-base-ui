import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardBackdropHost from './__fixtures__/PreviewCardBackdropHost.svelte';

describe('<PreviewCard.Backdrop />', () => {
  describeConformance(PreviewCard.Backdrop, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardBackdropHost,
    wrapperProps: { mode: 'wrapper' },
  }));

  it('sets `pointer-events: none` style', async () => {
    const user = userEvent.setup();
    render(PreviewCardBackdropHost, { mode: 'pointer-events' });

    await user.hover(screen.getByText('Open'));

    await waitFor(() => {
      expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
    });
  });
});
