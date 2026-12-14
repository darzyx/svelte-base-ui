import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { PreviewCard } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import PreviewCardTriggerHost from './__fixtures__/PreviewCardTriggerHost.svelte';

describe('<PreviewCard.Trigger />', () => {
  describeConformance(PreviewCard.Trigger, () => ({
    refInstanceof: window.HTMLAnchorElement,
    wrapper: PreviewCardTriggerHost,
    wrapperProps: { mode: 'wrapper' },
  }));

  it('throws without PreviewCard.Root or a handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(PreviewCardTriggerHost, { mode: 'outside' })).toThrow(
        'Base UI: <PreviewCard.Trigger> must be either used within a <PreviewCard.Root> component or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
