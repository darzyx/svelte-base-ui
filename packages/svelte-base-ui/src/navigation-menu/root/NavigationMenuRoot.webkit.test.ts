import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { OPEN_DELAY } from '../utils/constants.js';
import NavMenuRootHost from '../__fixtures__/NavMenuRootHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, webkit: true },
    },
  };
});

function mockBoundingClientRect(
  element: Element,
  rect: { x: number; y: number; width: number; height: number },
) {
  const domRect = {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    top: rect.y,
    left: rect.x,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
    toJSON: () => ({}),
  } satisfies DOMRect;

  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(domRect);
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<NavigationMenu.Root /> (Safari)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('blocks top-level pointer events for hover-open menus', async () => {
    render(NavMenuRootHost, { scenario: 'basic' });
    const trigger = screen.getByTestId('trigger-1');

    await fireEvent.mouseEnter(trigger);
    await fireEvent.mouseMove(trigger);
    await vi.advanceTimersByTimeAsync(OPEN_DELAY);
    await flushMicrotasks();

    const topLevelList = screen.getByTestId('top-level-list');

    expect(screen.queryByTestId('popup-1')).not.toBe(null);
    expect(topLevelList.style.pointerEvents).toBe('none');
    expect(document.body.style.pointerEvents).toBe('');
  });

  it('keeps nested safePolygon pointer events scoped on WebKit', async () => {
    render(NavMenuRootHost, { scenario: 'inline-nested' });
    const trigger1 = screen.getByTestId('trigger-1');

    await fireEvent.mouseEnter(trigger1);
    await fireEvent.mouseMove(trigger1);
    await vi.advanceTimersByTimeAsync(OPEN_DELAY);
    await flushMicrotasks();

    const nestedList = screen.getByTestId('inline-nested-list');
    const nestedTrigger1 = screen.getByTestId('nested-trigger-1');
    const nestedViewport = screen.getByTestId('inline-nested-viewport');

    mockBoundingClientRect(nestedTrigger1, { x: 0, y: 40, width: 100, height: 40 });
    mockBoundingClientRect(nestedViewport, { x: 200, y: 0, width: 300, height: 300 });
    await fireEvent.mouseEnter(nestedTrigger1);

    expect(nestedList.style.pointerEvents).toBe('none');
    expect(document.body.style.pointerEvents).toBe('');
  });
});
