import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import AnchorPositioningLazyFlipHost from './__fixtures__/AnchorPositioningLazyFlipHost.svelte';

describe('useAnchorPositioning (browser)', () => {
  afterEach(() => {
    cleanup();
  });

  it('locks a flipped alignment after the popup shrinks', async () => {
    render(AnchorPositioningLazyFlipHost, { props: { lazyFlip: 'placement' } });
    const floating = screen.getByTestId('floating');

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-align', 'end');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Shrink' }));

    await waitFor(() => {
      const anchorBottom = screen.getByTestId('anchor').getBoundingClientRect().bottom;
      const floatingBottom = floating.getBoundingClientRect().bottom;
      expect(Math.abs(anchorBottom - floatingBottom)).toBeLessThan(1);
    });

    expect(floating).toHaveAttribute('data-align', 'end');
  });

  it('leaves the alignment free when lazy flipping is side-only', async () => {
    render(AnchorPositioningLazyFlipHost, { props: { lazyFlip: true } });
    const floating = screen.getByTestId('floating');

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-align', 'end');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Shrink' }));

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-align', 'start');
    });
  });

  it('locks a flipped side after the popup shrinks', async () => {
    render(AnchorPositioningLazyFlipHost, { props: { side: 'bottom', align: 'center' } });
    const floating = screen.getByTestId('floating');

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-side', 'top');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Shrink' }));

    await waitFor(() => {
      const anchorTop = screen.getByTestId('anchor').getBoundingClientRect().top;
      const floatingBottom = floating.getBoundingClientRect().bottom;
      expect(Math.abs(anchorTop - floatingBottom)).toBeLessThan(1);
    });

    expect(floating).toHaveAttribute('data-side', 'top');
  });

  it('flips back to the preferred side without lazy flipping', async () => {
    render(AnchorPositioningLazyFlipHost, {
      props: { side: 'bottom', align: 'center', lazyFlip: false },
    });
    const floating = screen.getByTestId('floating');

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-side', 'top');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Shrink' }));

    await waitFor(() => {
      expect(floating).toHaveAttribute('data-side', 'bottom');
    });
  });
});
