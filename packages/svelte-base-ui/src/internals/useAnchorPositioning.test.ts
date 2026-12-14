import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';

const shiftSpy = vi.hoisted(() => vi.fn());

vi.mock('@floating-ui/dom', async () => {
  const actual = await vi.importActual<typeof import('@floating-ui/dom')>('@floating-ui/dom');
  return {
    ...actual,
    shift: ((...args: Parameters<typeof actual.shift>) => {
      shiftSpy(...args);
      return actual.shift(...args);
    }) satisfies typeof actual.shift,
  };
});

import AnchorPositioningShiftHost from './__fixtures__/AnchorPositioningShiftHost.svelte';

describe('useAnchorPositioning', () => {
  beforeEach(() => {
    shiftSpy.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('uses the visual viewport for shift by default', () => {
    render(AnchorPositioningShiftHost);

    expect(shiftSpy).toHaveBeenCalled();
    expect(shiftSpy.mock.calls[0]?.[0]?.rootBoundary).toBe(undefined);
  });

  it.each([
    { shift: { rootBoundary: 'layoutViewport' as const }, crossAxis: false },
    { shift: { crossAxis: true, rootBoundary: 'layoutViewport' as const }, crossAxis: true },
  ])('uses the configured shift options', ({ shift, crossAxis }) => {
    render(AnchorPositioningShiftHost, { props: { shift: shift as any } });

    expect(shiftSpy.mock.calls[0]?.[0]?.rootBoundary).toBe('layoutViewport');
    expect(shiftSpy.mock.calls[0]?.[0]?.crossAxis).toBe(crossAxis);
  });
});
