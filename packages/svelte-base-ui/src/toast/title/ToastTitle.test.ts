import { describe } from 'vitest';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';

describe('<Toast.Title />', () => {
  describeConformance(Toast.Title, () => ({
    refInstanceof: HTMLHeadingElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'root' },
  }));
});
