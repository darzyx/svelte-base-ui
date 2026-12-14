import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.Group />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('renders a div with the `group` role', () => {
    render(MenuPartsHost, { props: { scenario: 'group-basic' } });
    expect(screen.getByRole('group')).toBeInTheDocument();
  });
});
