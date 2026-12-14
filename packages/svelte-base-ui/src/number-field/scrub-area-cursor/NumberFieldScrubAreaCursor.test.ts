import { expect, vi, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { NumberField } from '../index.js';
import { platform } from '../../utils/platform/index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NumberFieldScrubAreaCursorWrapper from '../__fixtures__/NumberFieldScrubAreaCursorWrapper.svelte';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

const isWebKit = platform.engine.webkit;

// This component doesn't render on WebKit.
describe.skipIf(isWebKit)('<NumberField.ScrubAreaCursor />', () => {
  describeConformance(NumberField.ScrubAreaCursor, () => ({
    refInstanceof: HTMLSpanElement,
    wrapper: NumberFieldScrubAreaCursorWrapper,
    skipHydration: true,
  }));

  it('has presentation role', () => {
    render(NumberFieldTestHost, { withInput: false, withScrubArea: true });
    expect(screen.queryByRole('presentation')).not.toBe(null);
  });

  it('throws a descriptive error when rendered outside <NumberField.ScrubArea>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() =>
        render(NumberFieldTestHost, {
          withInput: false,
          renderCursorOutsideScrubArea: true,
        }),
      ).toThrow(
        'Base UI: NumberFieldScrubAreaContext is missing. NumberFieldScrubArea parts must be placed within <NumberField.ScrubArea>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('renders when using mouse input', async () => {
    const originalRequestPointerLock = Element.prototype.requestPointerLock;

    try {
      Element.prototype.requestPointerLock = vi.fn().mockResolvedValue(undefined);
      const user = userEvent.setup();

      render(NumberFieldTestHost, {
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
        scrubAreaCursorProps: { 'data-testid': 'scrub-area-cursor' },
      });

      const scrubArea = screen.getByTestId('scrub-area');
      await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
      await Promise.resolve();

      expect(screen.queryByTestId('scrub-area-cursor')).not.toBe(null);
    } finally {
      Element.prototype.requestPointerLock = originalRequestPointerLock;
    }
  });

  it('only renders a cursor for the active scrub area', async () => {
    const originalRequestPointerLock = Element.prototype.requestPointerLock;

    try {
      Element.prototype.requestPointerLock = vi.fn().mockResolvedValue(undefined);
      const user = userEvent.setup();

      render(NumberFieldTestHost, {
        withScrubArea: true,
        secondScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area-1' },
        scrubArea2Props: { 'data-testid': 'scrub-area-2' },
        scrubAreaCursorProps: { 'data-testid': 'scrub-area-cursor' },
        scrubAreaCursor2Props: { 'data-testid': 'scrub-area-cursor' },
      });

      const firstScrubArea = screen.getByTestId('scrub-area-1');
      await user.pointer({ target: firstScrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
      await Promise.resolve();

      expect(screen.queryAllByTestId('scrub-area-cursor')).toHaveLength(1);
    } finally {
      Element.prototype.requestPointerLock = originalRequestPointerLock;
    }
  });

  it('does not render when using touch input', async () => {
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      withInput: false,
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaCursorProps: { 'data-testid': 'scrub-area-cursor' },
    });

    const scrubArea = screen.getByRole('presentation');
    await user.pointer({ target: scrubArea, keys: '[TouchA>]', pointerName: 'touch' });
    await Promise.resolve();

    expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
  });

  it('handles pointer lock denial through requestPointerLock API', async () => {
    const originalRequestPointerLock = Element.prototype.requestPointerLock;

    try {
      const requestLockStub = vi.fn(() => {
        throw new Error('User denied pointer lock');
      });
      Element.prototype.requestPointerLock =
        requestLockStub as typeof Element.prototype.requestPointerLock;

      const user = userEvent.setup();

      render(NumberFieldTestHost, {
        withInput: false,
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaCursorProps: { 'data-testid': 'scrub-area-cursor' },
      });

      const scrubArea = screen.getByRole('presentation');
      await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
      await Promise.resolve();

      expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
      expect(requestLockStub).toHaveBeenCalled();
    } finally {
      Element.prototype.requestPointerLock = originalRequestPointerLock;
    }
  });

  it('does not render after a quick tap when pointer lock resolves later', async () => {
    const originalRequestPointerLock = Element.prototype.requestPointerLock;

    try {
      let resolvePointerLock!: () => void;
      Element.prototype.requestPointerLock = vi.fn().mockReturnValue(
        new Promise<void>((resolve) => {
          resolvePointerLock = resolve;
        }),
      );

      const user = userEvent.setup();

      render(NumberFieldTestHost, {
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
        scrubAreaCursorProps: { 'data-testid': 'scrub-area-cursor' },
      });

      const scrubArea = screen.getByTestId('scrub-area');

      await user.pointer({ target: scrubArea, keys: '[MouseLeft>]', pointerName: 'mouse' });
      await user.pointer({ target: scrubArea, keys: '[/MouseLeft]', pointerName: 'mouse' });
      await fireEvent(window, new Event('pointerup'));

      resolvePointerLock();
      await Promise.resolve();
      await Promise.resolve();

      expect(screen.queryByTestId('scrub-area-cursor')).toBe(null);
    } finally {
      Element.prototype.requestPointerLock = originalRequestPointerLock;
    }
  });
});
