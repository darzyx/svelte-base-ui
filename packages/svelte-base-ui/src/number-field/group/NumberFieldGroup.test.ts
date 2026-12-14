import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { NumberField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

describe('<NumberField.Group />', () => {
  describeConformance(NumberField.Group, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: NumberField.Root,
  }));

  it('has role prop', () => {
    render(NumberFieldTestHost, { withGroup: true, withInput: false });
    expect(screen.queryByRole('group')).not.toBe(null);
  });
});
