import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardPopupHost from './__fixtures__/PreviewCardPopupHost.svelte';

describe('<PreviewCard.Popup />', () => {
  describeConformance(PreviewCard.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardPopupHost,
    wrapperProps: { mode: 'wrapper' },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <PreviewCard.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PreviewCardPopupHost, { mode: 'outside-root' })).toThrow(
        'Base UI: PreviewCardRootContext is missing. PreviewCard parts must be placed within <PreviewCard.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('throws a descriptive error when rendered outside <PreviewCard.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PreviewCardPopupHost, { mode: 'outside-positioner' })).toThrow(
        'Base UI: PreviewCardPositionerContext is missing. PreviewCardPositioner parts must be placed within <PreviewCard.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('should render the children', () => {
    render(PreviewCardPopupHost, { mode: 'children' });

    expect(screen.getByText('Content')).not.toBe(null);
  });
});
