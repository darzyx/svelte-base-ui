import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { ScrollArea } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ScrollAreaRegressionHost from './__fixtures__/ScrollAreaRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<ScrollArea />', () => {
  describeConformance(ScrollArea.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('applies base-ui-disable-scrollbar class and injects CSP-aware WebKit scrollbar hide rule', () => {
    render(ScrollAreaRegressionHost, { nonce: 'test-nonce-123' });

    const viewport = screen.getByTestId('sa-viewport');
    expect(viewport.classList.contains('base-ui-disable-scrollbar')).toBe(true);

    const styleEl = document.head.querySelector('style[data-base-ui-disable-scrollbar]');
    expect(styleEl).not.toBeNull();
    expect(styleEl?.getAttribute('nonce')).toBe('test-nonce-123');
    expect(styleEl?.textContent).toContain('::-webkit-scrollbar{display:none}');
  });

  it('computes RTL horizontal scrollbar track click offset with negative sign', async () => {
    render(ScrollAreaRegressionHost, { direction: 'rtl' });

    const viewport = screen.getByTestId('sa-viewport');
    const barX = screen.getByTestId('sa-bar-x');

    Object.defineProperty(viewport, 'scrollWidth', { value: 500, configurable: true });
    Object.defineProperty(viewport, 'clientWidth', { value: 100, configurable: true });
    Object.defineProperty(barX, 'offsetWidth', { value: 200, configurable: true });
    vi.spyOn(barX, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 200,
      top: 0,
      bottom: 10,
      width: 200,
      height: 10,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    // Click near left edge (ratio = 0.25) -> in RTL scrolls toward end: -(1 - 0.25) * 400 = -300
    await fireEvent.pointerDown(barX, { button: 0, clientX: 50, clientY: 5 });
    expect(viewport.scrollLeft).toBe(-300);
  });
});
