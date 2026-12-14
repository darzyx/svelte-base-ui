import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Checkbox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import CheckboxIndicatorUpstreamHost from './__fixtures__/CheckboxIndicatorUpstreamHost.svelte';

describe('<Checkbox.Indicator />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  describeConformance(Checkbox.Indicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: Checkbox.Root,
    wrapperProps: { checked: true },
    renderTag: 'span',
  }));

  it('throws a descriptive error when rendered outside <Checkbox.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Checkbox.Indicator)).toThrow(
        'Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('should not render indicator by default', () => {
    render(CheckboxIndicatorUpstreamHost, { scenario: 'default' });
    const indicator = screen.queryByTestId('indicator');
    expect(indicator).toBe(null);
  });

  it('should render indicator when checked', () => {
    render(CheckboxIndicatorUpstreamHost, { scenario: 'checked' });
    const indicator = screen.getByTestId('indicator');
    expect(indicator).not.toBe(null);
  });

  describe('prop: keepMounted', () => {
    it('should keep indicator mounted when unchecked', () => {
      render(CheckboxIndicatorUpstreamHost, { scenario: 'keep-mounted-unchecked' });
      const indicator = screen.getByTestId('indicator');
      expect(indicator).not.toBe(null);
    });

    it('should keep indicator mounted when checked', () => {
      render(CheckboxIndicatorUpstreamHost, { scenario: 'keep-mounted-checked' });
      const indicator = screen.getByTestId('indicator');
      expect(indicator).not.toBe(null);
    });

    it('should keep indicator mounted when indeterminate', () => {
      render(CheckboxIndicatorUpstreamHost, { scenario: 'keep-mounted-indeterminate' });
      const indicator = screen.getByTestId('indicator');
      expect(indicator).not.toBe(null);
    });
  });
});
