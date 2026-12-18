import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Tabs } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TabsTabConformanceWrapper from './__fixtures__/TabsTabConformanceWrapper.svelte';
import TabsTabUpstreamHost from './__fixtures__/TabsTabUpstreamHost.svelte';

describe('<Tabs.Tab />', () => {
  describeConformance(Tabs.Tab, () => ({
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    wrapper: TabsTabConformanceWrapper,
    componentProps: { value: '1' },
  }));

  describe('prop: nativeButton', () => {
    it('renders as an anchor and toggles selection when `nativeButton` is false', async () => {
      const user = userEvent.setup();
      render(TabsTabUpstreamHost, { mode: 'anchor' });
      await tick();

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0].tagName).toBe('A');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');

      await user.click(tabs[1]);

      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });
  });

  it('throws a descriptive error when rendered outside <Tabs.List>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TabsTabUpstreamHost, { mode: 'outside-list' })).toThrow(
        'Base UI: TabsListContext is missing. TabsList parts must be placed within <Tabs.List>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('pointer interaction', () => {
    it('does not re-commit the value when the active tab is pressed', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: true,
        onValueChange: handleValueChange,
      });
      await tick();

      const [firstTab] = screen.getAllByRole('tab');
      await user.pointer({ keys: '[MouseLeft]', target: firstTab });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(firstTab).toHaveAttribute('aria-selected', 'true');
    });

    it('does not activate a disabled tab that is pressed and focused', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: true,
        disabledSecond: true,
        onValueChange: handleValueChange,
      });
      await tick();

      const [firstTab, secondTab] = screen.getAllByRole('tab');
      await user.pointer({ keys: '[MouseLeft]', target: secondTab });
      secondTab.focus();
      await tick();

      expect(secondTab).toHaveFocus();
      expect(handleValueChange).not.toHaveBeenCalled();
      expect(firstTab).toHaveAttribute('aria-selected', 'true');
      expect(secondTab).toHaveAttribute('aria-selected', 'false');
    });

    it('does not activate a tab focused by a held secondary-button press', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: true,
        onValueChange: handleValueChange,
      });
      await tick();

      const [, secondTab] = screen.getAllByRole('tab');
      await user.pointer({ keys: '[MouseRight>]', target: secondTab });
      secondTab.focus();
      await tick();

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(secondTab).toHaveAttribute('aria-selected', 'false');
    });

    it('activates on focus again once a secondary-button press has ended', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: true,
        onValueChange: handleValueChange,
      });
      await tick();

      const [firstTab, secondTab] = screen.getAllByRole('tab');
      await user.pointer({ keys: '[MouseRight]', target: secondTab });

      expect(handleValueChange).not.toHaveBeenCalled();

      firstTab.focus();
      await user.keyboard('{ArrowRight}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(secondTab).toHaveAttribute('aria-selected', 'true');
    });

    it('activates on focus again once a secondary-button press is cancelled', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: true,
        onValueChange: handleValueChange,
      });
      await tick();

      const [firstTab, secondTab] = screen.getAllByRole('tab');
      await fireEvent.pointerDown(secondTab, { button: 2 });
      await fireEvent.pointerCancel(secondTab);

      firstTab.focus();
      await user.keyboard('{ArrowRight}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(secondTab).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('keyboard activation', () => {
    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('activates the focused tab with %s when `activateOnFocus` is false', async (_label, key) => {
      const user = userEvent.setup();
      render(TabsTabUpstreamHost, {
        mode: 'two-tabs',
        activateOnFocus: false,
      });
      await tick();

      const [firstTab, secondTab] = screen.getAllByRole('tab');
      firstTab.focus();
      await user.keyboard('{ArrowRight}');

      expect(secondTab).toHaveFocus();
      expect(secondTab).toHaveAttribute('aria-selected', 'false');

      await user.keyboard(key);

      expect(secondTab).toHaveAttribute('aria-selected', 'true');
      expect(firstTab).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: render', () => {
    it('labels the panel with the id of the render element', async () => {
      render(TabsTabUpstreamHost, { mode: 'render-custom-id' });
      await tick();

      expect(screen.getByRole('tab')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', async () => {
      render(TabsTabUpstreamHost, { mode: 'render-undefined-id' });
      await tick();

      expect(screen.getByRole('tab')).not.toHaveAttribute('id');
      expect(screen.getByRole('tabpanel')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
