import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

describe('<NavigationMenu.Arrow />', () => {
  describeConformance(NavigationMenu.Arrow, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'positioner', value: 'test' },
    skipHydration: true, // Rendered inside FloatingPortal (client-only mount)
  }));

  it('throws a descriptive error when rendered outside <NavigationMenu.Positioner>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() =>
        render(NavMenuPartsHost, { scenario: 'arrow-missing-positioner' }),
      ).toThrow(
        'Base UI: NavigationMenuPositionerContext is missing. NavigationMenuPositioner parts must be placed within <NavigationMenu.Positioner>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
