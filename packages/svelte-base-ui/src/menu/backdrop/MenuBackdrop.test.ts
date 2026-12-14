import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.Backdrop />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describeConformance(Menu.Backdrop, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'portal' },
    skipHydration: true,
  }));

  it('sets `pointer-events: none` style if opened by hover', async () => {
    vi.useFakeTimers();
    render(MenuPartsHost, {
      props: { scenario: 'backdrop-hover', openOnHover: true, delay: 0 },
    });

    const trigger = screen.getByText('Open');
    await fireEvent.mouseEnter(trigger);
    await vi.advanceTimersByTimeAsync(0);

    expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
  });

  it('does not set `pointer-events: none` style if opened by click', async () => {
    render(MenuPartsHost, {
      props: { scenario: 'backdrop-hover', openOnHover: true, delay: 0 },
    });

    const trigger = screen.getByText('Open');
    await fireEvent.click(trigger);

    expect(screen.getByTestId('backdrop').style.pointerEvents).not.toBe('none');
  });

  it('does not set `pointer-events: none` style if open without a trigger', () => {
    render(MenuPartsHost, { props: { scenario: 'backdrop-no-trigger' } });

    expect(screen.getByTestId('backdrop').style.pointerEvents).not.toBe('none');
  });
});
