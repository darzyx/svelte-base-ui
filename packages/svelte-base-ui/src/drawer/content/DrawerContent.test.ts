import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Drawer } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DrawerContentWrapper from './__fixtures__/DrawerContentWrapper.svelte';
import DrawerContentHost from './__fixtures__/DrawerContentHost.svelte';

describe('<Drawer.Content />', () => {
  describeConformance(Drawer.Content, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: DrawerContentWrapper,
    skipHydration: true,
  }));

  it('does not add public swipe-ignore attributes', () => {
    render(DrawerContentHost);

    expect(screen.getByTestId('content')).not.toHaveAttribute('data-swipe-ignore');
    expect(screen.getByTestId('content')).not.toHaveAttribute('data-base-ui-swipe-ignore');
  });
});
