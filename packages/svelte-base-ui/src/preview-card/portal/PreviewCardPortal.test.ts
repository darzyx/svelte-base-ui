import { describe } from 'vitest';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardPortalHost from './__fixtures__/PreviewCardPortalHost.svelte';

describe('<PreviewCard.Portal />', () => {
  describeConformance(PreviewCard.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardPortalHost,
    componentProps: { keepMounted: true },
    skipHydration: true,
  }));
});
