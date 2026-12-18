import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import SelectFilterPartsWrapper from '../__fixtures__/SelectFilterPartsWrapper.svelte';
import SelectFilterPartsErrorHost from '../__fixtures__/SelectFilterPartsErrorHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Select filter parts conformance', () => {
  describeConformance(Select.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    button: true,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'root' },
  }));

  describeConformance(Select.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'popup', withInput: false },
    skipHydration: true,
  }));

  describeConformance(Select.Clear, () => ({
    refInstanceof: window.HTMLButtonElement,
    button: true,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'popup', defaultValue: 'query' },
    skipHydration: true,
  }));

  it('excludes Clear from the tab order and accessibility tree', () => {
    render(SelectFilterPartsErrorHost, { scenario: 'clear-a11y' });

    const clear = screen.getByLabelText('Clear filter');
    expect(clear).toHaveAttribute('tabindex', '-1');
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button', { name: 'Clear filter' })).toBe(null);
  });

  describeConformance(Select.Empty, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describeConformance(Select.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'positioner' },
    skipHydration: true,
  }));

  describeConformance(Select.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describeConformance(Select.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Select.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    button: true,
    componentProps: { value: 'a' },
    wrapper: SelectFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  it.each([
    { part: 'Input', scenario: 'input-missing' as const },
    { part: 'Clear', scenario: 'clear-missing' as const },
    { part: 'Empty', scenario: 'empty-missing' as const },
  ])(
    'throws when <Select.$part> is rendered without a filter provider',
    ({ part, scenario }) => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        expect(() => render(SelectFilterPartsErrorHost, { scenario })).toThrow(
          `<Select.${part}> must be placed in a select wrapped in <Select.FilterProvider>.`,
        );
      } finally {
        errorSpy.mockRestore();
      }
    },
  );

  it('throws when a filter part renders in a plain select', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() =>
        render(SelectFilterPartsErrorHost, { scenario: 'input-in-plain-select' }),
      ).toThrow('<Select.Input> must be placed in a select wrapped in <Select.FilterProvider>.');
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('hydrates a filterable select from SSR markup without warnings, errors, or duplicate IDs', async () => {
    const result = await renderAndHydrate({
      component: SelectFilterPartsErrorHost,
      props: { scenario: 'ssr-full' },
    });
    try {
      const trigger = result.container.querySelector('[data-testid="trigger"]');
      expect(trigger).not.toBe(null);
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    } finally {
      result.cleanup();
    }
  });
});
