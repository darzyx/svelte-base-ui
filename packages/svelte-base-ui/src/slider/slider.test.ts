import { describe, expect, it } from 'vitest';
import { Slider } from './index.js';
import { resolveThumbCollision } from './utils.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Slider />', () => {
  describeConformance(Slider.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('resolveThumbCollision handles push, swap, and none cleanly', () => {
    expect(
      resolveThumbCollision('push', [20, 40], [20, 40], [20, 40], 0, 50, 0, 100, 1, 0),
    ).toEqual({ value: [50, 50], thumbIndex: 0, didSwap: false });

    expect(
      resolveThumbCollision('swap', [20, 40], [20, 40], [20, 40], 0, 60, 0, 100, 1, 0),
    ).toEqual({ value: [40, 60], thumbIndex: 1, didSwap: true });

    expect(
      resolveThumbCollision('none', [20, 40], [20, 40], [20, 40], 0, 60, 0, 100, 1, 5),
    ).toEqual({ value: [35, 40], thumbIndex: 0, didSwap: false });
  });
});
