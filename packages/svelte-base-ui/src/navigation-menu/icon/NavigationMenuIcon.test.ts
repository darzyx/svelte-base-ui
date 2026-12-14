import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

describe('<NavigationMenu.Icon />', () => {
  describeConformance(NavigationMenu.Icon, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'item' },
  }));

  it('throws a descriptive error when rendered outside <NavigationMenu.Item>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() =>
        render(NavMenuPartsHost, { scenario: 'icon-missing-item' }),
      ).toThrow(
        'Base UI: NavigationMenuItem parts must be used within a <NavigationMenu.Item>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
