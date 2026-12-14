import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Accordion } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import AccordionItemWrapper from '../__fixtures__/AccordionItemWrapper.svelte';

describe('<Accordion.Header />', () => {
  it('throws when rendered outside an Accordion.Item', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Accordion.Header)).toThrow(
        'Base UI: AccordionItemContext is missing. Accordion parts must be placed within <Accordion.Item>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describeConformance(Accordion.Header, () => ({
    wrapper: AccordionItemWrapper,
    refInstanceof: window.HTMLHeadingElement,
  }));
});
