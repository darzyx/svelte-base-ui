import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Toolbar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToolbarSeparatorUpstreamHost from './__fixtures__/ToolbarSeparatorUpstreamHost.svelte';

describe('<Toolbar.Separator />', () => {
  describeConformance(Toolbar.Separator, () => ({
    wrapper: Toolbar.Root,
    refInstanceof: window.HTMLDivElement,
  }));

  it.each([
    ['horizontal', 'vertical'],
    ['vertical', 'horizontal'],
  ] as const)('uses a %s separator in a %s toolbar', (separatorOrientation, toolbarOrientation) => {
    render(ToolbarSeparatorUpstreamHost, { toolbarOrientation });

    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', separatorOrientation);
  });

  it('allows its orientation to be overridden', () => {
    render(ToolbarSeparatorUpstreamHost, {
      toolbarOrientation: 'horizontal',
      separatorOrientation: 'horizontal',
    });

    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('throws a descriptive error when rendered outside Toolbar.Root', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Toolbar.Separator)).toThrow(
        'Base UI: ToolbarRootContext is missing. Toolbar parts must be placed within <Toolbar.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
