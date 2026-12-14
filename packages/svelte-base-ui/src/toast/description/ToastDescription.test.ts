import { describe } from 'vitest';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';

describe('<Toast.Description />', () => {
  describeConformance(Toast.Description, () => ({
    refInstanceof: HTMLParagraphElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'root' },
  }));
});
