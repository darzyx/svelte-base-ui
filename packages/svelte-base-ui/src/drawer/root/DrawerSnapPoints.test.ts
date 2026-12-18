import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import type { DrawerSnapPoint } from '../types.js';
import DrawerSnapPointsHost from './__fixtures__/DrawerSnapPointsHost.svelte';

function readProbe() {
  return JSON.parse(screen.getByTestId('snap-point-probe').textContent || '{}') as {
    resolvedSnapPoints: Array<{ value: DrawerSnapPoint; height: number; offset: number }>;
    activeSnapPointOffset: number | null;
  };
}

describe('Drawer snap point composition', () => {
  it('resolves supported units, filters invalid values, clamps heights, and keeps the last duplicate', async () => {
    const previousFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = '20px';

    try {
      render(DrawerSnapPointsHost, {
        snapPoints: [
          Number.NaN,
          'invalid',
          'invalidpx',
          'invalidrem',
          -1,
          '2rem',
          '100px',
          200,
          200.5,
          800,
        ],
        snapPoint: 200,
      });

      await waitFor(() => {
        expect(readProbe().resolvedSnapPoints).toEqual([
          { value: -1, height: 0, offset: 300 },
          { value: '2rem', height: 40, offset: 260 },
          { value: '100px', height: 100, offset: 200 },
          { value: 200.5, height: 200.5, offset: 99.5 },
          { value: 800, height: 300, offset: 0 },
        ]);
      });
      expect(readProbe().activeSnapPointOffset).toBe(99.5);
      expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
        '99.5px',
      );
    } finally {
      document.documentElement.style.fontSize = previousFontSize;
    }
  });

  it('compares a height only with the later snap points that were kept', async () => {
    render(DrawerSnapPointsHost, { snapPoints: [102, '101px', '100px'] });

    await waitFor(() => {
      expect(readProbe().resolvedSnapPoints).toEqual([
        { value: 102, height: 102, offset: 198 },
        { value: '100px', height: 100, offset: 200 },
      ]);
    });
  });

  it('uses fractional and pixel snap points and resolves null or invalid active values as closed', async () => {
    const { rerender } = render(DrawerSnapPointsHost, {
      snapPoints: [0.5, 200, '2rem'],
      snapPoint: 200,
    });

    await waitFor(() => {
      expect(readProbe().activeSnapPointOffset).toBe(100);
    });

    await rerender({ snapPoints: [0.5, 200, '2rem'], snapPoint: null });
    await tick();
    expect(readProbe().activeSnapPointOffset).toBeNull();
    expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
      '0px',
    );

    await rerender({ snapPoints: [0.5, 200, '2rem'], snapPoint: 'invalid' });
    await tick();
    expect(readProbe().activeSnapPointOffset).toBeNull();
  });

  it('produces no resolved snap point when the list is empty', () => {
    render(DrawerSnapPointsHost, { snapPoints: [] });

    expect(readProbe().resolvedSnapPoints).toEqual([]);
    expect(readProbe().activeSnapPointOffset).toBeNull();
  });

  it('resolves a single snap point without a deduplication pass', async () => {
    render(DrawerSnapPointsHost, { snapPoints: ['100px'], snapPoint: '100px' });

    await waitFor(() => {
      expect(readProbe().resolvedSnapPoints).toEqual([
        { value: '100px', height: 100, offset: 200 },
      ]);
    });
    expect(readProbe().activeSnapPointOffset).toBe(200);
  });
});
