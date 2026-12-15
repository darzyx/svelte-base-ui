import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

const createNavigationMenuAnchorPositioningSpy = vi.hoisted(() => vi.fn());

vi.mock('../utils/createNavigationMenuAnchorPositioning.svelte.js', async () => {
  const actual = await vi.importActual<
    typeof import('../utils/createNavigationMenuAnchorPositioning.svelte.js')
  >('../utils/createNavigationMenuAnchorPositioning.svelte.js');

  return {
    ...actual,
    createNavigationMenuAnchorPositioning: ((
      ...args: Parameters<typeof actual.createNavigationMenuAnchorPositioning>
    ) => {
      createNavigationMenuAnchorPositioningSpy(...args);
      return actual.createNavigationMenuAnchorPositioning(...args);
    }) satisfies typeof actual.createNavigationMenuAnchorPositioning,
  };
});

describe('<NavigationMenu.Positioner />', () => {
  beforeEach(() => {
    createNavigationMenuAnchorPositioningSpy.mockClear();
  });

  describeConformance(NavigationMenu.Positioner, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'portal', value: 'test' },
    skipHydration: true, // Rendered inside FloatingPortal (client-only mount)
  }));

  it('uses the layout viewport', () => {
    render(NavMenuPartsHost, { scenario: 'positioner-basic' });

    const lastCallArg = createNavigationMenuAnchorPositioningSpy.mock.lastCall?.[0];
    expect(lastCallArg?.shift?.()).toEqual({
      rootBoundary: 'layoutViewport',
    });
  });

  it('throws a descriptive error when rendered outside <NavigationMenu.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(NavMenuPartsHost, { scenario: 'positioner-missing-portal' })).toThrow(
        'Base UI: <NavigationMenu.Portal> is missing.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
