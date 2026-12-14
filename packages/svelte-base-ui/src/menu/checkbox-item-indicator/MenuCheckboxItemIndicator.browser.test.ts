import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.CheckboxItemIndicator /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  it('keeps indicator mounted while CSS animation runs on uncheck', async () => {
    const { rerender } = render(MenuPartsHost, {
      props: {
        scenario: 'checkbox-indicator',
        checked: true,
        indicatorAnimation: true,
        labelText: 'indicator-anim-ending',
      },
    });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).toBeInTheDocument();

    await rerender({
      scenario: 'checkbox-indicator',
      checked: false,
      indicatorAnimation: true,
      labelText: 'indicator-anim-ending',
    });

    await waitFor(() => {
      expect(indicator).toHaveAttribute('data-ending-style');
    });
    expect(indicator.isConnected).toBe(true);

    await waitFor(() => {
      expect(screen.queryByTestId('indicator')).toBeNull();
    });
  });

  it('keeps indicator mounted while CSS transition runs on uncheck', async () => {
    const { rerender } = render(MenuPartsHost, {
      props: {
        scenario: 'checkbox-indicator',
        checked: true,
        indicatorAnimation: true,
        labelText: 'indicator-trans-ending',
      },
    });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).toBeInTheDocument();

    await rerender({
      scenario: 'checkbox-indicator',
      checked: false,
      indicatorAnimation: true,
      labelText: 'indicator-trans-ending',
    });

    await waitFor(() => {
      expect(indicator).toHaveAttribute('data-ending-style');
    });
    expect(indicator.isConnected).toBe(true);

    await waitFor(() => {
      expect(screen.queryByTestId('indicator')).toBeNull();
    });
  });

  it('unmounts immediately when there is no CSS animation or transition', async () => {
    const { rerender } = render(MenuPartsHost, {
      props: {
        scenario: 'checkbox-indicator',
        checked: true,
        indicatorAnimation: false,
        labelText: '',
      },
    });

    expect(screen.getByTestId('indicator')).toBeInTheDocument();

    await rerender({
      scenario: 'checkbox-indicator',
      checked: false,
      indicatorAnimation: false,
      labelText: '',
    });

    await waitFor(() => {
      expect(screen.queryByTestId('indicator')).toBeNull();
    });
  });
});
