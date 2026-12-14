import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPositionerHost from '../__fixtures__/MenuPositionerHost.svelte';

const createAnchorPositioningSpy = vi.hoisted(() => vi.fn());

vi.mock('../../internals/createAnchorPositioning.svelte.js', async () => {
  const actual = await vi.importActual<
    typeof import('../../internals/createAnchorPositioning.svelte.js')
  >('../../internals/createAnchorPositioning.svelte.js');

  return {
    ...actual,
    createAnchorPositioning: ((
      ...args: Parameters<typeof actual.createAnchorPositioning>
    ) => {
      createAnchorPositioningSpy(...args);
      return actual.createAnchorPositioning(...args);
    }) satisfies typeof actual.createAnchorPositioning,
  };
});

describe('<Menu.Positioner />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    createAnchorPositioningSpy.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('throws when rendered outside Menu.Portal', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        render(MenuPositionerHost, { props: { scenario: 'missing-portal' } }),
      ).toThrow('Base UI: <Menu.Portal> is missing.');
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('enables lazy flipping for a filter menu', () => {
    render(MenuPositionerHost, { props: { scenario: 'filter-menu' } });
    const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
    const lazyFlip = typeof opts?.lazyFlip === 'function' ? opts.lazyFlip() : opts?.lazyFlip;
    expect(lazyFlip).toBe('placement');
  });

  it('leaves lazy flipping off for a plain menu', () => {
    render(MenuPositionerHost, { props: { scenario: 'plain-menu' } });
    const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
    const lazyFlip = typeof opts?.lazyFlip === 'function' ? opts.lazyFlip() : opts?.lazyFlip;
    expect(lazyFlip).toBe(false);
  });

  describeConformance(Menu.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'portal' },
    skipHydration: true,
  }));

  describe('layout viewport', () => {
    it('uses the layout viewport for a root context menu', () => {
      render(MenuPositionerHost, { props: { scenario: 'context-menu' } });
      const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
      const shift = typeof opts?.shift === 'function' ? opts.shift() : opts?.shift;
      expect(shift).toEqual({
        crossAxis: true,
        rootBoundary: 'layoutViewport',
      });
    });

    it('disables cross-axis shifting when side collision avoidance is flip', () => {
      render(MenuPositionerHost, {
        props: { scenario: 'context-menu', collisionAvoidance: { side: 'flip' } },
      });
      const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
      const shift = typeof opts?.shift === 'function' ? opts.shift() : opts?.shift;
      expect(shift).toEqual({
        crossAxis: false,
        rootBoundary: 'layoutViewport',
      });
    });

    it('preserves explicit context-menu placement and offsets', () => {
      render(MenuPositionerHost, {
        props: {
          scenario: 'context-menu',
          side: 'right',
          align: 'center',
          sideOffset: 11,
          alignOffset: 13,
        },
      });
      const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
      expect(opts?.side?.()).toBe('right');
      expect(opts?.align?.()).toBe('center');
      expect(opts?.sideOffset?.()).toBe(11);
      expect(opts?.alignOffset?.()).toBe(13);
    });

    it('uses the visual viewport for a context menu submenu', () => {
      render(MenuPositionerHost, { props: { scenario: 'context-menu-submenu' } });
      expect(createAnchorPositioningSpy).toHaveBeenCalled();
      const opts = createAnchorPositioningSpy.mock.lastCall?.[0];
      const shift = typeof opts?.shift === 'function' ? opts.shift() : opts?.shift;
      expect(shift).toBeUndefined();
    });
  });

  it('closes an open submenu with a sibling reason when its controlled parent closes', async () => {
    const onSubmenuOpenChange = vi.fn();
    const { rerender } = render(MenuPositionerHost, {
      props: { scenario: 'controlled-parent-submenu', open: true, onSubmenuOpenChange },
    });

    expect(screen.queryByTestId('submenu-popup')).not.toBeNull();

    await rerender({
      scenario: 'controlled-parent-submenu',
      open: false,
      onSubmenuOpenChange,
    });

    await waitFor(() => {
      expect(onSubmenuOpenChange.mock.lastCall?.[0]).toBe(false);
    });
    expect(onSubmenuOpenChange.mock.lastCall?.[1]?.reason).toBe('sibling-open');
  });
});
