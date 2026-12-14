import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import tlUserEvent from '@testing-library/user-event';
import { userEvent } from 'vitest/browser';
import SliderIndicatorBrowserHost from './__fixtures__/SliderIndicatorBrowserHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Slider.Indicator /> (browser)', () => {
  const parityCases = (['horizontal-ltr', 'horizontal-rtl', 'vertical-ltr'] as const).flatMap(
    (axis) =>
      (['center', 'edge'] as const).flatMap((alignment) =>
        (['single', 'range'] as const).map((valueShape) => ({ axis, alignment, valueShape })),
      ),
  );

  it.each(parityCases)(
    'preserves keyboard and indicator parity for $axis $alignment $valueShape sliders',
    async ({ axis, alignment, valueShape }) => {
      const vertical = axis === 'vertical-ltr';
      const direction = axis === 'horizontal-rtl' ? 'rtl' : 'ltr';
      const range = valueShape === 'range';
      const edge = alignment === 'edge';

      const screen = await render(SliderIndicatorBrowserHost, { axis, alignment, valueShape });

      const indicator = screen.getByTestId('indicator').element() as HTMLElement;
      const startSide = vertical ? 'bottom' : 'insetInlineStart';
      const sizeSide = vertical ? 'height' : 'width';
      const start = edge ? '32%' : '30%';
      const size = edge ? '36%' : '40%';
      let expectedStartSide = range ? start : '0px';
      let expectedSizeSide = range ? size : start;
      if (edge) {
        expectedStartSide = range ? 'var(--start-position)' : '0px';
        expectedSizeSide = range ? 'var(--relative-size)' : 'var(--start-position)';
      }

      await expect.poll(() => indicator.style.visibility).toBe('');
      expect(indicator.style[startSide]).toBe(expectedStartSide);
      expect(indicator.style[sizeSide]).toBe(expectedSizeSide);
      // Only edge-aligned (inset) indicators expose the positioning custom properties.
      expect(indicator.style.getPropertyValue('--start-position')).toBe(edge ? start : '');
      expect(indicator.style.getPropertyValue('--relative-size')).toBe(edge && range ? size : '');

      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="range"]'));
      const input = inputs[0]!;
      let incrementKey = 'ArrowRight';
      if (vertical) {
        incrementKey = 'ArrowUp';
      } else if (direction === 'rtl') {
        incrementKey = 'ArrowLeft';
      }

      const user = tlUserEvent.setup();
      await user.tab();
      await userEvent.keyboard(`{${incrementKey}}{PageUp}{PageDown}{End}`);
      await expect.poll(() => input.getAttribute('aria-valuenow')).toBe(range ? '70' : '100');
      await userEvent.keyboard('{Home}');
      await expect.poll(() => input.getAttribute('aria-valuenow')).toBe('0');
    },
  );
});
