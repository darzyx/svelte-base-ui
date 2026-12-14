import { afterEach, beforeEach, expect, vi, describe, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { platform } from '../../utils/platform/index.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual =
    await vi.importActual<typeof import('../../utils/platform/index.js')>(
      '../../utils/platform/index.js',
    );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, gecko: true },
    },
  };
});

describe.skipIf(platform.engine.webkit)('<NumberField.ScrubArea /> on Gecko (browser)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays releasing the pointer lock so soft clicks are not swallowed', async () => {
    const onValueCommitted = vi.fn();

    const screen = await render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0, 'data-testid': 'root', onValueCommitted },
      withScrubArea: true,
      withScrubAreaCursor: true,
      scrubAreaProps: { 'data-testid': 'scrub-area' },
    });

    const scrubArea = screen.getByTestId('scrub-area').element() as HTMLElement;
    const root = screen.getByTestId('root').element() as HTMLElement;
    const input = screen.getByRole('textbox').element() as HTMLInputElement;
    const box = scrubArea.getBoundingClientRect();

    scrubArea.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      }),
    );
    scrubArea.dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, movementX: 10, movementY: 0 }),
    );
    await Promise.resolve();

    expect(input.value).toBe('10');

    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await Promise.resolve();

    expect(onValueCommitted).not.toHaveBeenCalled();
    expect(root.hasAttribute('data-scrubbing')).toBe(true);

    await vi.advanceTimersByTimeAsync(20);

    expect(onValueCommitted.mock.calls.length).toBe(1);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
    expect(root.hasAttribute('data-scrubbing')).toBe(false);
  });
});
