import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Fieldset } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import FormTestHost from '../form/__fixtures__/FormTestHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Fieldset />', () => {
  describeConformance(Fieldset.Root, () => ({
    refInstanceof: HTMLFieldSetElement,
  }));

  it('associates Fieldset.Legend id with Fieldset.Root aria-labelledby', () => {
    render(FormTestHost);
    const fieldset = screen.getByTestId('fieldset');
    const legend = screen.getByTestId('legend');
    expect(legend.id).toBeTruthy();
    expect(fieldset.getAttribute('aria-labelledby')).toBe(legend.id);
  });
});
