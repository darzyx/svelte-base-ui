import { describe } from 'vitest';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';

describe('<Dialog.Description />', () => {
  describeConformance(Dialog.Description, () => ({
    refInstanceof: HTMLParagraphElement,
    wrapper: DialogPopupWrapper,
    skipHydration: true,
  }));
});
