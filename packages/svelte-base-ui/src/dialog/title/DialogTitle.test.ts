import { describe } from 'vitest';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';

describe('<Dialog.Title />', () => {
  describeConformance(Dialog.Title, () => ({
    refInstanceof: HTMLHeadingElement,
    wrapper: DialogPopupWrapper,
    skipHydration: true,
  }));
});
