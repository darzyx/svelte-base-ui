import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.RadioItemIndicator />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.RadioItemIndicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'radio-item' },
    skipHydration: true,
  }));

  it('does not render when unchecked unless keepMounted is true', async () => {
    const { rerender } = render(MenuPartsHost, {
      props: { scenario: 'radio-indicator', radioValue: 'b', keepMounted: false },
    });

    expect(screen.queryByTestId('indicator')).toBeNull();

    await rerender({ scenario: 'radio-indicator', radioValue: 'a', keepMounted: false });
    expect(screen.queryByTestId('indicator')).not.toBeNull();
    expect(screen.getByTestId('indicator')).toHaveAttribute('data-checked', '');

    await rerender({ scenario: 'radio-indicator', radioValue: 'b', keepMounted: true });
    expect(screen.queryByTestId('indicator')).not.toBeNull();
    expect(screen.getByTestId('indicator')).toHaveAttribute('data-unchecked', '');
  });
});
