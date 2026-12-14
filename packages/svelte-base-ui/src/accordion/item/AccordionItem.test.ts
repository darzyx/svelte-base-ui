import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Accordion } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Accordion.Item />', () => {
  it('throws when rendered outside an Accordion.Root', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Accordion.Item)).toThrow(
        'Base UI: AccordionRootContext is missing. Accordion parts must be placed within <Accordion.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describeConformance(Accordion.Item, () => ({
    wrapper: Accordion.Root,
    refInstanceof: window.HTMLDivElement,
  }));
});
