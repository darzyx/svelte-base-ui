import { afterEach, beforeEach, describe } from 'vitest';
import { Radio } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Radio.Indicator />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  describeConformance(Radio.Indicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Radio.Root,
    wrapperProps: { value: '' },
    componentProps: { keepMounted: true },
    renderTag: 'span',
  }));
});
