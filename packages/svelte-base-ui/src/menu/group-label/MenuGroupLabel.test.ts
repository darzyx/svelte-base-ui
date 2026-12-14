import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';
import MenuPartsHost from '../__fixtures__/MenuPartsHost.svelte';

describe('<Menu.GroupLabel />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.GroupLabel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'group' },
  }));

  describe('a11y attributes', () => {
    it('has the aria-hidden="true" attribute by default', () => {
      render(MenuPartsHost, { props: { scenario: 'group-label-in-group' } });
      expect(screen.getByText('Test group')).toHaveAttribute('aria-hidden', 'true');
    });

    it('allows overriding aria-hidden', () => {
      render(MenuPartsHost, {
        props: { scenario: 'group-label-in-group', labelAriaHidden: 'false' },
      });
      expect(screen.getByText('Test group')).toHaveAttribute('aria-hidden', 'false');
    });

    it('references the generated id in Menu.Group `aria-labelledby`', () => {
      render(MenuPartsHost, { props: { scenario: 'group-label-in-group' } });
      const group = screen.getByRole('group');
      const groupLabel = screen.getByText('Test group');
      expect(groupLabel.id).toBeTruthy();
      expect(group).toHaveAttribute('aria-labelledby', groupLabel.id);
    });

    it('references the manually provided id in Menu.Group `aria-labelledby`', () => {
      render(MenuPartsHost, {
        props: { scenario: 'group-label-in-group', labelId: 'test-group' },
      });
      const group = screen.getByRole('group');
      expect(group).toHaveAttribute('aria-labelledby', 'test-group');
    });

    it('references the generated id in Menu.RadioGroup `aria-labelledby`', () => {
      render(MenuPartsHost, { props: { scenario: 'group-label-in-radio-group' } });
      const group = screen.getByRole('group');
      const groupLabel = screen.getByText('Test group');
      expect(groupLabel.id).toBeTruthy();
      expect(group).toHaveAttribute('aria-labelledby', groupLabel.id);
    });

    it('references the manually provided id in Menu.RadioGroup `aria-labelledby`', () => {
      render(MenuPartsHost, {
        props: { scenario: 'group-label-in-radio-group', labelId: 'test-radio-group' },
      });
      const group = screen.getByRole('group');
      expect(group).toHaveAttribute('aria-labelledby', 'test-radio-group');
    });

    it('clears `aria-labelledby` when unmounted', async () => {
      const { rerender } = render(MenuPartsHost, {
        props: { scenario: 'group-label-in-group', showLabel: true },
      });

      const group = screen.getByRole('group');
      expect(group).toHaveAttribute('aria-labelledby');

      await rerender({ scenario: 'group-label-in-group', showLabel: false });
      expect(group).not.toHaveAttribute('aria-labelledby');
    });

    it('does not clear a replacement label id when an earlier label unmounts', async () => {
      const { rerender } = render(MenuPartsHost, {
        props: { scenario: 'group-label-in-group', showLabel: true, showLabel2: true },
      });

      const group = screen.getByRole('group');
      const secondLabel = screen.getByText('Second label');
      expect(group).toHaveAttribute('aria-labelledby', secondLabel.id);

      await rerender({ scenario: 'group-label-in-group', showLabel: false, showLabel2: true });
      expect(group).toHaveAttribute('aria-labelledby', secondLabel.id);
    });

    it('throws when rendered outside Menu.Group or Menu.RadioGroup', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        expect(() =>
          render(MenuPartsHost, { props: { scenario: 'group-label-outside' } }),
        ).toThrow(
          'Base UI: MenuGroupContext is missing. Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.',
        );
        expect(() =>
          render(MenuPartsHost, { props: { scenario: 'group-label-in-root-only' } }),
        ).toThrow(
          'Base UI: MenuGroupContext is missing. Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.',
        );
      } finally {
        errorSpy.mockRestore();
      }
    });
  });
});
