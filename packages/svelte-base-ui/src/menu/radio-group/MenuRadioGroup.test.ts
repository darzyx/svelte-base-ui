import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.RadioGroup />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.RadioGroup, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  it('renders a div with the `group` role', () => {
    render(MenuPartsHost, { props: { scenario: 'radio-group-basic' } });
    expect(screen.getByRole('group')).toBeInTheDocument();
  });
});
