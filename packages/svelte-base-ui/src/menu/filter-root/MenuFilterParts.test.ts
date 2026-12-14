import { render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';
import MenuFilterPartsWrapper from '../__fixtures__/MenuFilterPartsWrapper.svelte';

describe('Menu filter parts conformance', () => {
  describeConformance(Menu.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    button: true,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'root' },
  }));

  describeConformance(Menu.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'popup', withInput: false },
    skipHydration: true,
  }));

  describeConformance(Menu.Clear, () => ({
    refInstanceof: window.HTMLButtonElement,
    button: true,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'popup', defaultValue: 'query' },
    skipHydration: true,
  }));

  it('excludes Clear from the tab order and accessibility tree', () => {
    render(MenuFilterBatchAHost, { scenario: 'parts-clear-a11y' });

    const clear = screen.getByLabelText('Clear filter');
    expect(clear).toHaveAttribute('tabindex', '-1');
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button', { name: 'Clear filter' })).toBe(null);
  });

  describeConformance(Menu.Empty, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describeConformance(Menu.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describeConformance(Menu.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'positioner' },
    skipHydration: true,
  }));

  describeConformance(Menu.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    button: true,
    baseProps: { nativeButton: false },
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.LinkItem, () => ({
    refInstanceof: window.HTMLAnchorElement,
    baseProps: { href: '#' },
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.CheckboxItem, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.RadioGroup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.RadioItem, () => ({
    refInstanceof: window.HTMLDivElement,
    baseProps: { value: 'value' },
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'radio-group' },
    skipHydration: true,
  }));

  describeConformance(Menu.Group, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.Arrow, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));

  describeConformance(Menu.Backdrop, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'portal' },
    skipHydration: true,
  }));

  describeConformance(Menu.Separator, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'list' },
    skipHydration: true,
  }));

  describeConformance(Menu.SubmenuTrigger, () => ({
    refInstanceof: window.HTMLDivElement,
    button: true,
    baseProps: { nativeButton: false },
    wrapper: MenuFilterPartsWrapper,
    wrapperProps: { mode: 'submenu-root' },
    skipHydration: true,
  }));

  it('throws when Trigger is rendered without a root or handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuFilterBatchAHost, { scenario: 'parts-trigger-missing' })).toThrow(
        'Base UI: <Menu.Trigger> must be either used within a <Menu.Root> component or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it.each([
    ['Input', 'parts-input-missing'],
    ['Clear', 'parts-clear-missing'],
    ['Empty', 'parts-empty-missing'],
  ] as const)('throws when <Menu.%s> is rendered without a filter provider', (part, scenario) => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenuFilterBatchAHost, { scenario })).toThrow(
        `Base UI: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
