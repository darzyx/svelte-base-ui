import { describe } from 'vitest';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardArrowHost from './__fixtures__/PreviewCardArrowHost.svelte';

describe('<PreviewCard.Arrow />', () => {
  describeConformance(PreviewCard.Arrow, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: PreviewCardArrowHost,
    skipHydration: true,
  }));
});
