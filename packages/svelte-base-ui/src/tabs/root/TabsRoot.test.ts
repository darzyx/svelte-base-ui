import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Tabs } from '../index.js';
import type { TabsRootChangeEventDetails, TabsTabValue } from '../types.js';
import { describeConformance } from '../../test/describeConformance.js';
import TabsRootUpstreamHost from './__fixtures__/TabsRootUpstreamHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<Tabs.Root />', () => {
  describeConformance(Tabs.Root, () => ({
    componentProps: { value: 0 },
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describe('prop: children', () => {
    it('should accept a null child', async () => {
      render(TabsRootUpstreamHost, { mode: 'null-child' });
      await flushMicrotasks();

      expect(screen.getAllByRole('tab')).toHaveLength(1);
    });

    it('should support empty children', async () => {
      const { container } = render(TabsRootUpstreamHost, { mode: 'empty' });

      expect(container.firstElementChild?.children.length).toBe(0);
      expect(container.firstElementChild).toHaveTextContent('');
    });

    it('puts the selected child in tab order', async () => {
      const { rerender } = render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 1,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([-1, 0]);

      await rerender({
        hasControlledValue: true,
        value: 0,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1]);
    });

    it('sets the aria-labelledby attribute on tab panels to the corresponding tab id', async () => {
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 'tab-0',
        tabs: [
          { value: 'tab-0' },
          { value: 'tab-1', id: 'explicit-tab-id-1' },
          { value: 'tab-2' },
          { value: 'tab-3', id: 'explicit-tab-id-3' },
        ],
        panels: [
          { value: 'tab-1', keepMounted: true },
          { value: 'tab-0', keepMounted: true },
          { value: 'tab-2', keepMounted: true },
          { value: 'tab-3', keepMounted: true },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      const tabPanels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(tabPanels[0]).toHaveAttribute('aria-labelledby', tabs[1].id);
      expect(tabPanels[1]).toHaveAttribute('aria-labelledby', tabs[0].id);
      expect(tabPanels[2]).toHaveAttribute('aria-labelledby', tabs[2].id);
      expect(tabPanels[3]).toHaveAttribute('aria-labelledby', tabs[3].id);
    });

    it('sets the aria-controls attribute on tabs to the corresponding tab panel id', async () => {
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 'tab-0',
        tabs: [
          { value: 'tab-0' },
          { value: 'tab-1', id: 'explicit-tab-id-1' },
          { value: 'tab-2' },
          { value: 'tab-3', id: 'explicit-tab-id-3' },
        ],
        panels: [
          { value: 'tab-1', keepMounted: true },
          { value: 'tab-0', keepMounted: true },
          { value: 'tab-2', keepMounted: true },
          { value: 'tab-3', keepMounted: true },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      const tabPanels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(tabs[0]).toHaveAttribute('aria-controls', tabPanels[1].id);
      expect(tabs[1]).toHaveAttribute('aria-controls', tabPanels[0].id);
      expect(tabs[2]).toHaveAttribute('aria-controls', tabPanels[2].id);
      expect(tabs[3]).toHaveAttribute('aria-controls', tabPanels[3].id);
    });

    it('sets aria-controls on the first tab when no value is provided', async () => {
      render(TabsRootUpstreamHost, {
        tabs: [{ value: 0 }, { value: 1 }],
        panels: [
          { value: 0, keepMounted: true },
          { value: 1, keepMounted: true },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      const tabPanels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(tabs[0]).toHaveAttribute('aria-controls', tabPanels[0].id);
      expect(tabs[1]).toHaveAttribute('aria-controls', tabPanels[1].id);
      expect(tabPanels[0]).toHaveAttribute('aria-labelledby', tabs[0].id);
      expect(tabPanels[1]).toHaveAttribute('aria-labelledby', tabs[1].id);
    });

    it('syncs aria-controls to the mounted tab panel when keepMounted is false', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 'tab-0',
        tabs: [
          { value: 'tab-0', label: 'Tab 0' },
          { value: 'tab-1', label: 'Tab 1' },
        ],
        panels: [
          { value: 'tab-0', label: 'Panel 0' },
          { value: 'tab-1', label: 'Panel 1' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      const [firstTabPanel] = screen.getAllByRole('tabpanel');

      expect(tabs[0]).toHaveAttribute('aria-controls', firstTabPanel.id);
      expect(tabs[1]).not.toHaveAttribute('aria-controls');

      await user.click(tabs[1]);

      await waitFor(() => {
        expect(tabs[1]).toHaveAttribute('aria-controls', screen.getByText('Panel 1').id);
      });

      const [secondTabPanel] = screen.getAllByRole('tabpanel');
      expect(secondTabPanel).toHaveTextContent('Panel 1');
      expect(tabs[0]).not.toHaveAttribute('aria-controls');
    });

    it('cleans and replaces panel registrations', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, { mode: 'strict-panels' });
      await flushMicrotasks();

      const [tabA, tabB] = screen.getAllByRole('tab');

      expect(tabA).toHaveAttribute(
        'aria-controls',
        screen.getByRole('tabpanel', { hidden: true }).id,
      );
      expect(tabB).not.toHaveAttribute('aria-controls');

      await user.click(screen.getByRole('button', { name: 'replace' }));
      await flushMicrotasks();
      expect(tabA).not.toHaveAttribute('aria-controls');
      expect(tabB).toHaveAttribute(
        'aria-controls',
        screen.getByRole('tabpanel', { hidden: true }).id,
      );

      await user.click(screen.getByRole('button', { name: 'unmount' }));
      await flushMicrotasks();
      expect(tabA).not.toHaveAttribute('aria-controls');
      expect(tabB).not.toHaveAttribute('aria-controls');

      await user.click(screen.getByRole('button', { name: 'remount' }));
      await flushMicrotasks();
      expect(tabA).not.toHaveAttribute('aria-controls');
      expect(tabB).toHaveAttribute(
        'aria-controls',
        screen.getByRole('tabpanel', { hidden: true }).id,
      );
    });
  });

  describe('prop: value', () => {
    it('should pass selected prop to children', async () => {
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 1,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      const tabElements = screen.getAllByRole('tab');
      expect(tabElements[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('should support values of different types', async () => {
      const tabValues = [0, '1', { value: 2 }, () => 3, Symbol('4'), /5/];

      render(TabsRootUpstreamHost, {
        tabs: tabValues.map((value) => ({ value })),
        panels: tabValues.map((value) => ({ value, keepMounted: true })),
      });
      await flushMicrotasks();

      const tabElements = screen.getAllByRole('tab');
      const tabPanelElements = screen.getAllByRole('tabpanel', { hidden: true });

      for (let index = 0; index < tabValues.length; index += 1) {
        expect(tabPanelElements[index]).toHaveAttribute('aria-labelledby', tabElements[index].id);

        tabElements[index].click();
        await tick();

        expect(tabElements[index]).toHaveAttribute('aria-selected', 'true');
        expect(tabPanelElements[index]).not.toHaveAttribute('hidden');
      }
    });

    it('should support a function as the default value', async () => {
      const functionValue = () => 1;

      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: functionValue,
        tabs: [{ value: 0 }, { value: functionValue }],
      });
      await flushMicrotasks();

      const tabElements = screen.getAllByRole('tab');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('disabled tabs', () => {
    it('should select the second tab when the first one is disabled', async () => {
      render(TabsRootUpstreamHost, {
        tabs: [
          { value: 0, disabled: true, label: 'Disabled tab' },
          { value: 1, label: 'Enabled tab' },
        ],
        panels: [
          { value: 0, keepMounted: true, label: 'Disabled panel' },
          { value: 1, keepMounted: true, label: 'Enabled panel' },
        ],
      });
      await flushMicrotasks();

      const [disabledTab, enabledTab] = screen.getAllByRole('tab');
      const [disabledPanel, enabledPanel] = screen.getAllByRole('tabpanel', { hidden: true });

      expect(disabledTab).toHaveAttribute('aria-selected', 'false');
      expect(enabledTab).toHaveAttribute('aria-selected', 'true');
      expect(disabledPanel).toHaveAttribute('hidden');
      expect(enabledPanel).not.toHaveAttribute('hidden');
      expect(enabledPanel).toHaveTextContent('Enabled panel');
    });

    it('should select the third tab when first two tabs are disabled', async () => {
      render(TabsRootUpstreamHost, {
        tabs: [
          { value: 0, disabled: true, testId: 'tab-0', label: 'Tab 0' },
          { value: 1, disabled: true, testId: 'tab-1', label: 'Tab 1' },
          { value: 2, testId: 'tab-2', label: 'Tab 2' },
          { value: 3, testId: 'tab-3', label: 'Tab 3' },
        ],
        panels: [
          { value: 0, label: 'Panel 0' },
          { value: 1, label: 'Panel 1' },
          { value: 2, label: 'Panel 2' },
          { value: 3, label: 'Panel 3' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');

      expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[3]).toHaveAttribute('aria-selected', 'false');
    });

    it('should still honor explicit defaultValue even if it points to a disabled tab', async () => {
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        tabs: [
          { value: 0, disabled: true, testId: 'tab-0', label: 'Tab 0' },
          { value: 1, testId: 'tab-1', label: 'Tab 1' },
          { value: 2, testId: 'tab-2', label: 'Tab 2' },
        ],
        panels: [
          { value: 0, label: 'Panel 0' },
          { value: 1, label: 'Panel 1' },
          { value: 2, label: 'Panel 2' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');

      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[2]).toHaveAttribute('aria-selected', 'false');
    });

    it(
      'continues honoring an initially disabled explicit defaultValue after defaultValue changes',
      async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        const { rerender } = render(TabsRootUpstreamHost, {
          hasDefaultValue: true,
          defaultValue: 0,
          tabs: [
            { value: 0, disabled: true, label: 'Tab 0' },
            { value: 1, label: 'Tab 1' },
            { value: 2, label: 'Tab 2' },
          ],
        });
        await flushMicrotasks();

        const tabs = screen.getAllByRole('tab');
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

        await rerender({
          hasDefaultValue: true,
          defaultValue: 1,
          tabs: [
            { value: 0, disabled: true, label: 'Tab 0' },
            { value: 1, label: 'Tab 1' },
            { value: 2, label: 'Tab 2' },
          ],
        });
        await flushMicrotasks();

        expect(errorSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            'Base UI: A component is changing the default value state of an uncontrolled Tabs after being initialized.',
          ),
        );

        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
        expect(tabs[2]).toHaveAttribute('aria-selected', 'false');
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('should still honor explicit value prop even if it points to a disabled tab', async () => {
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        tabs: [
          { value: 0, disabled: true, testId: 'tab-0', label: 'Tab 0' },
          { value: 1, testId: 'tab-1', label: 'Tab 1' },
          { value: 2, testId: 'tab-2', label: 'Tab 2' },
        ],
        panels: [
          { value: 0, label: 'Panel 0' },
          { value: 1, label: 'Panel 1' },
          { value: 2, label: 'Panel 2' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');

      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[2]).toHaveAttribute('aria-selected', 'false');
    });

    it('does not set tabIndex=0 on disabled tabs when they are programmatically selected', async () => {
      const { rerender } = render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 1,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
        panels: [
          { value: 0, label: 'Panel 0' },
          { value: 1, label: 'Panel 1' },
          { value: 2, label: 'Panel 2' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');

      expect(tabs[1]).toHaveAttribute('tabindex', '0');
      expect(tabs[0]).toHaveAttribute('tabindex', '-1');
      expect(tabs[2]).toHaveAttribute('tabindex', '-1');

      await rerender({
        hasControlledValue: true,
        value: 0,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
        panels: [
          { value: 0, label: 'Panel 0' },
          { value: 1, label: 'Panel 1' },
          { value: 2, label: 'Panel 2' },
        ],
      });
      await flushMicrotasks();

      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[0]).toHaveAttribute('tabindex', '-1');
      expect(tabs[1]).toHaveAttribute('tabindex', '0');
    });

    it('does not select any tab when all tabs are disabled', async () => {
      render(TabsRootUpstreamHost, {
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, disabled: true, label: 'Tab 1' },
          { value: 2, disabled: true, label: 'Tab 2' },
        ],
        panels: [
          { value: 0, keepMounted: true, label: 'Panel 0' },
          { value: 1, keepMounted: true, label: 'Panel 1' },
          { value: 2, keepMounted: true, label: 'Panel 2' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      const panels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[2]).toHaveAttribute('aria-selected', 'false');

      expect(panels[0]).toHaveAttribute('hidden');
      expect(panels[1]).toHaveAttribute('hidden');
      expect(panels[2]).toHaveAttribute('hidden');
    });
  });

  describe('prop: onValueChange', () => {
    it('when `activateOnFocus = true` should call onValueChange on pointerdown', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      const handlePointerDown = vi.fn();
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        onValueChange: handleChange,
        activateOnFocus: true,
        tabs: [{ value: 0 }, { value: 1, onPointerDown: handlePointerDown }],
      });
      await flushMicrotasks();

      await user.pointer({ keys: '[MouseLeft>]', target: screen.getAllByRole('tab')[1] });
      expect(handleChange.mock.calls.length).toBe(1);
      expect(handlePointerDown.mock.calls.length).toBe(1);
    });

    it('should not call onValueChange on non-main button clicks', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        onValueChange: handleChange,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      await fireEvent.click(screen.getAllByRole('tab')[1], { button: 2 });
      expect(handleChange.mock.calls.length).toBe(0);
    });

    it('should not call onValueChange when already active', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        onValueChange: handleChange,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      await fireEvent.click(screen.getAllByRole('tab')[0]);
      expect(handleChange.mock.calls.length).toBe(0);
    });

    it('when `activateOnFocus = true` should call onValueChange if an unactive tab gets focused', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        onValueChange: handleChange,
        activateOnFocus: true,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      const [firstTab] = screen.getAllByRole('tab');
      firstTab.focus();

      await fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
    });

    it('when `activateOnFocus = false` should not call onValueChange if an unactive tab gets focused', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 1,
        onValueChange: handleChange,
        activateOnFocus: false,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      const [firstTab] = screen.getAllByRole('tab');
      firstTab.focus();

      expect(handleChange.mock.calls.length).toBe(0);
    });

    it('calls onValueChange when auto-selecting the first tab on mount', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        onValueChange: handleChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(0);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('none');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onValueChange with the selected value when the implicit default matches a later tab', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        onValueChange: handleChange,
        tabs: [
          { value: 1, label: 'Tab 1' },
          { value: 0, label: 'Tab 0' },
          { value: 2, label: 'Tab 2' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(0);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onValueChange when the implicit first tab is disabled', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        onValueChange: handleChange,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('none');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('does not cancel automatic value changes', async () => {
      const handleChange = vi.fn(
        (_value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );
      render(TabsRootUpstreamHost, {
        onValueChange: handleChange,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');
      expect(handleChange.mock.calls[0][1].event).toBeInstanceOf(Event);
      expect(handleChange.mock.calls[0][1].event.type).toBe('base-ui');
      expect(handleChange.mock.calls[0][1].trigger).toBe(undefined);
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('none');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('does not move an uncontrolled selection when a user-initiated change is canceled', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn(
        (_value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => {
          if (eventDetails.reason === 'none') {
            eventDetails.cancel();
          }
        },
      );

      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        onValueChange: handleChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
      });
      await flushMicrotasks();

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

      await user.click(tabs[1]);

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.calls[0][1].reason).toBe('none');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    });

    it('calls onValueChange with null when all tabs are initially disabled', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        onValueChange: handleChange,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, disabled: true, label: 'Tab 1' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(null);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('none');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    });

    it('does not emit missing when an enabled tab appears after all tabs were disabled', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-enable-second',
        onValueChange: handleChange,
        enableSecond: false,
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(null);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');

      await rerender({
        mode: 'toggle-enable-second',
        onValueChange: handleChange,
        enableSecond: true,
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    });

    it('does not call onValueChange on initial render when defaultValue is provided', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 1,
        onValueChange: handleChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(0);

      const tabs = screen.getAllByRole('tab');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('does not call onValueChange on initial render when defaultValue is null', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: null,
        onValueChange: handleChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(0);

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    });

    it('treats defaultValue={undefined} as an implicit default when the first tab is disabled', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: undefined,
        onValueChange: handleChange,
        tabs: [
          { value: 0, disabled: true, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
      expect(handleChange.mock.calls[0][1].reason).toBe('initial');
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('none');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onValueChange when the selected tab becomes disabled', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      await rerender({
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: true,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          1,
          expect.objectContaining({ reason: 'disabled', activationDirection: 'none' }),
        );
      });

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onValueChange when an explicit disabled default becomes disabled again', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: true,
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(0);
      expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');

      await rerender({
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: false,
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(0);
      expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');

      await rerender({
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: true,
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          1,
          expect.objectContaining({ reason: 'disabled' }),
        );
      });
      expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onValueChange when the selected tab becomes disabled with keepMounted panels', async () => {
      const handleChange = vi.fn();
      const panels = [
        { value: 0, keepMounted: true, label: 'Panel 0' },
        { value: 1, keepMounted: true, label: 'Panel 1' },
      ];
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: false,
        panels,
      });
      await flushMicrotasks();

      await rerender({
        mode: 'toggle-disable-first',
        onValueChange: handleChange,
        disableFirst: true,
        panels,
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          1,
          expect.objectContaining({ reason: 'disabled' }),
        );
      });

      const panelEls = screen.getAllByRole('tabpanel', { hidden: true });
      expect(panelEls[0]).toHaveAttribute('hidden');
      expect(panelEls[1]).not.toHaveAttribute('hidden');
    });

    it('calls onValueChange when the selected tab is removed', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-show-first',
        onValueChange: handleChange,
        showFirstTab: true,
      });
      await flushMicrotasks();

      await rerender({
        mode: 'toggle-show-first',
        onValueChange: handleChange,
        showFirstTab: false,
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          1,
          expect.objectContaining({ reason: 'missing' }),
        );
      });

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[0]).toHaveTextContent('Tab 1');
      expect(tabs[0]).toHaveAttribute('tabindex', '0');
    });

    it('calls onValueChange with null when the selected tab is removed and no tabs remain', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'toggle-show-tab',
        onValueChange: handleChange,
        showTab: true,
      });
      await flushMicrotasks();

      expect(screen.getByRole('tabpanel')).not.toHaveAttribute('hidden');

      await rerender({
        mode: 'toggle-show-tab',
        onValueChange: handleChange,
        showTab: false,
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          null,
          expect.objectContaining({ reason: 'missing' }),
        );
      });

      expect(screen.queryAllByRole('tab').length).toBe(0);
      expect(screen.getByRole('tabpanel', { hidden: true })).toHaveAttribute('hidden');
    });

    it('calls onValueChange with null when a populated tab list is replaced by an empty one', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'replace-empty-list',
        onValueChange: handleChange,
        empty: false,
      });
      await flushMicrotasks();

      expect(screen.getByRole('tabpanel')).not.toHaveAttribute('hidden');

      await rerender({
        mode: 'replace-empty-list',
        onValueChange: handleChange,
        empty: true,
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledWith(
          null,
          expect.objectContaining({ reason: 'missing' }),
        );
      });

      const panel = screen.getByRole('tabpanel', { hidden: true });
      expect(panel).toHaveAttribute('hidden');
      expect(panel).not.toHaveAttribute('aria-labelledby');
    });

    it('calls onValueChange when an explicit defaultValue points at a tab that is never present', async () => {
      const handleChange = vi.fn();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        onValueChange: handleChange,
        tabs: [
          { value: 1, label: 'Tab 1' },
          { value: 2, label: 'Tab 2' },
        ],
      });

      await waitFor(() => {
        expect(handleChange).toHaveBeenCalledExactlyOnceWith(
          1,
          expect.objectContaining({ reason: 'missing' }),
        );
      });

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    });

    it('does not emit a second change when the fallback resolves to the current value', async () => {
      const handleValueChange = vi.fn();
      render(TabsRootUpstreamHost, {
        onValueChange: handleValueChange,
        tabs: [
          { value: 'a', disabled: true, label: 'Stale duplicate' },
          { value: 'a', label: 'A' },
        ],
      });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toBe('a');
      expect(handleValueChange.mock.calls[0][1].reason).toBe('initial');
    });

    it('does not call onValueChange when a controlled selected tab becomes disabled', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(TabsRootUpstreamHost, {
        mode: 'controlled-disable-first',
        onValueChange: handleChange,
        disableFirst: false,
      });
      await flushMicrotasks();

      await rerender({
        mode: 'controlled-disable-first',
        onValueChange: handleChange,
        disableFirst: true,
      });
      await flushMicrotasks();

      expect(handleChange.mock.calls.length).toBe(0);
      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    });

    it(
      'keeps a roving focus entry point when a controlled selected tab is removed',
      async () => {
        const user = userEvent.setup();
        const handleChange = vi.fn();
        const { rerender } = render(TabsRootUpstreamHost, {
          mode: 'controlled-remove-last',
          onValueChange: handleChange,
          showLastTab: true,
        });
        await flushMicrotasks();

        await rerender({
          mode: 'controlled-remove-last',
          onValueChange: handleChange,
          showLastTab: false,
        });
        await flushMicrotasks();

        expect(handleChange).not.toHaveBeenCalled();
        const [firstTab, secondTab] = screen.getAllByRole('tab');
        expect(firstTab).toHaveAttribute('aria-selected', 'false');
        expect(secondTab).toHaveAttribute('aria-selected', 'false');
        expect([firstTab.tabIndex, secondTab.tabIndex]).toEqual([0, -1]);

        screen.getByRole('button', { name: 'Before' }).focus();
        await user.tab();

        expect(firstTab).toHaveFocus();

        await user.keyboard('{ArrowRight}');

        expect(secondTab).toHaveFocus();
        expect(handleChange).not.toHaveBeenCalled();
      },
    );
  });

  describe('prop: orientation', () => {
    it('does not add aria-orientation by default', async () => {
      render(TabsRootUpstreamHost, { mode: 'orientation-nested' });

      expect(screen.getByRole('tablist')).not.toHaveAttribute('aria-orientation');
    });

    it('adds the proper aria-orientation when vertical', async () => {
      render(TabsRootUpstreamHost, {
        mode: 'orientation-nested',
        orientation: 'vertical',
      });

      expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
    });
  });

  describe('pointer navigation', () => {
    it('selects the clicked tab', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        activateOnFocus: false,
        tabs: [
          { value: 0, label: 'Tab 1' },
          { value: 1, label: 'Tab 2' },
          { value: 2, label: 'Tab 3' },
        ],
        panels: [
          { value: 0, keepMounted: true, label: 'Panel 1' },
          { value: 1, keepMounted: true, label: 'Panel 2' },
          { value: 2, keepMounted: true, label: 'Panel 3' },
        ],
      });
      await flushMicrotasks();

      const tab2 = screen.getByRole('tab', { name: 'Tab 2' });
      await user.click(tab2);

      const panels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(panels[0]).toHaveAttribute('hidden');
      expect(panels[1]).not.toHaveAttribute('hidden');
      expect(panels[2]).toHaveAttribute('hidden');
    });

    it('does not select the clicked disabled tab', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        activateOnFocus: false,
        tabs: [
          { value: 0, label: 'Tab 1' },
          { value: 1, disabled: true, label: 'Tab 2' },
          { value: 2, label: 'Tab 3' },
        ],
        panels: [
          { value: 0, keepMounted: true, label: 'Panel 1' },
          { value: 1, keepMounted: true, label: 'Panel 2' },
          { value: 2, keepMounted: true, label: 'Panel 3' },
        ],
      });
      await flushMicrotasks();

      const tab2 = screen.getByRole('tab', { name: 'Tab 2' });
      await user.click(tab2);

      const panels = screen.getAllByRole('tabpanel', { hidden: true });

      expect(panels[0]).not.toHaveAttribute('hidden');
      expect(panels[1]).toHaveAttribute('hidden');
      expect(panels[2]).toHaveAttribute('hidden');
    });
  });

  describe('keyboard navigation when focus is on a tab', () => {
    const keyboardNavigationCases = [
      {
        name: 'horizontal ltr',
        orientation: 'horizontal' as const,
        direction: 'ltr' as const,
        previousItemKey: 'ArrowLeft',
        nextItemKey: 'ArrowRight',
      },
      {
        name: 'vertical',
        orientation: 'vertical' as const,
        direction: undefined,
        previousItemKey: 'ArrowUp',
        nextItemKey: 'ArrowDown',
      },
    ];

    describe.each(keyboardNavigationCases)(
      'when focus is on a tab element in a $name tablist',
      ({ orientation, direction, previousItemKey, nextItemKey }) => {
        describe(`${previousItemKey}`, () => {
          describe('with `activateOnFocus = false`', () => {
            it('moves focus to the last tab without activating it if focus is on the first tab', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 0,
                onValueChange: handleChange,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, , lastTab] = screen.getAllByRole('tab');
              firstTab.focus();

              await fireEvent.keyDown(firstTab, { key: previousItemKey });
              await flushMicrotasks();

              expect(lastTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to the previous tab without activating it', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 1,
                onValueChange: handleChange,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, secondTab] = screen.getAllByRole('tab');
              secondTab.focus();

              await fireEvent.keyDown(secondTab, { key: previousItemKey });
              await flushMicrotasks();

              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to a disabled tab without activating it', async () => {
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 2,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
              });
              await flushMicrotasks();

              const [, disabledTab, lastTab] = screen.getAllByRole('tab');
              lastTab.focus();

              await fireEvent.keyDown(lastTab, { key: previousItemKey });
              await flushMicrotasks();

              expect(disabledTab).toHaveFocus();
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });
          });

          describe('with `activateOnFocus = true`', () => {
            it('moves focus to the last tab while activating it if focus is on the first tab', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 0,
                onValueChange: handleChange,
                activateOnFocus: true,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, , lastTab] = screen.getAllByRole('tab');
              firstTab.focus();

              await fireEvent.keyDown(firstTab, { key: previousItemKey });
              await flushMicrotasks();

              expect(lastTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(1);
              expect(handleChange.mock.calls[0][0]).toBe(2);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to the previous tab while activating it', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 1,
                onValueChange: handleChange,
                activateOnFocus: true,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, secondTab] = screen.getAllByRole('tab');
              secondTab.focus();

              await fireEvent.keyDown(secondTab, { key: previousItemKey });
              await flushMicrotasks();

              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(1);
              expect(handleChange.mock.calls[0][0]).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });
          });

          it('moves focus to a disabled tab without activating it', async () => {
            const handleKeyDown = vi.fn();

            render(TabsRootUpstreamHost, {
              direction,
              orientation,
              hasControlledValue: true,
              value: 2,
              onKeyDown: handleKeyDown,
              tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
            });
            await flushMicrotasks();

            const [, disabledTab, lastTab] = screen.getAllByRole('tab');
            lastTab.focus();

            await fireEvent.keyDown(lastTab, { key: previousItemKey });
            await flushMicrotasks();

            expect(disabledTab).toHaveFocus();
            expect(handleKeyDown.mock.calls.length).toBe(1);
            expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
          });
        });

        describe(`${nextItemKey}`, () => {
          describe('with `activateOnFocus = false`', () => {
            it('moves focus to the first tab without activating it if focus is on the last tab', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 2,
                onValueChange: handleChange,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, , lastTab] = screen.getAllByRole('tab');
              lastTab.focus();

              await fireEvent.keyDown(lastTab, { key: nextItemKey });
              await flushMicrotasks();

              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to the next tab without activating it', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 1,
                onValueChange: handleChange,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [, secondTab, lastTab] = screen.getAllByRole('tab');
              secondTab.focus();

              await fireEvent.keyDown(secondTab, { key: nextItemKey });
              await flushMicrotasks();

              expect(lastTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to a disabled tab without activating it', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 0,
                onValueChange: handleChange,
                activateOnFocus: false,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, disabledTab, thirdTab] = screen.getAllByRole('tab');
              firstTab.focus();

              await fireEvent.keyDown(firstTab, { key: nextItemKey });
              await flushMicrotasks();

              expect(disabledTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);

              await fireEvent.keyDown(disabledTab, { key: nextItemKey });
              await flushMicrotasks();
              expect(thirdTab).toHaveFocus();
            });
          });

          describe('with `activateOnFocus = true`', () => {
            it('moves focus to the first tab while activating it if focus is on the last tab', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 2,
                onValueChange: handleChange,
                activateOnFocus: true,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab, , lastTab] = screen.getAllByRole('tab');
              lastTab.focus();

              await fireEvent.keyDown(lastTab, { key: nextItemKey });
              await flushMicrotasks();

              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(1);
              expect(handleChange.mock.calls[0][0]).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });

            it('moves focus to the next tab while activating it', async () => {
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();

              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 1,
                onValueChange: handleChange,
                activateOnFocus: true,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [, secondTab, lastTab] = screen.getAllByRole('tab');
              secondTab.focus();

              await fireEvent.keyDown(secondTab, { key: nextItemKey });
              await flushMicrotasks();

              expect(lastTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(1);
              expect(handleChange.mock.calls[0][0]).toBe(2);
              expect(handleKeyDown.mock.calls.length).toBe(1);
              expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
            });
          });

          it('moves focus to a disabled tab without activating it', async () => {
            const handleChange = vi.fn();
            const handleKeyDown = vi.fn();

            render(TabsRootUpstreamHost, {
              direction,
              orientation,
              hasControlledValue: true,
              value: 0,
              onValueChange: handleChange,
              onKeyDown: handleKeyDown,
              tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
            });
            await flushMicrotasks();

            const [firstTab, disabledTab, thirdTab] = screen.getAllByRole('tab');
            firstTab.focus();

            await fireEvent.keyDown(firstTab, { key: nextItemKey });
            await flushMicrotasks();

            expect(disabledTab).toHaveFocus();
            expect(handleChange.mock.calls.length).toBe(0);
            expect(handleKeyDown.mock.calls.length).toBe(1);
            expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);

            await fireEvent.keyDown(disabledTab, { key: nextItemKey });
            await flushMicrotasks();
            expect(thirdTab).toHaveFocus();
          });
        });

        describe('modifier keys', () => {
          it.each([
            { modifierKey: 'Shift' },
            { modifierKey: 'Control' },
            { modifierKey: 'Alt' },
            { modifierKey: 'Meta' },
          ])(
            'does not move focus when modifier key: $modifierKey is pressed',
            async ({ modifierKey }) => {
              const user = userEvent.setup();
              const handleChange = vi.fn();
              const handleKeyDown = vi.fn();
              render(TabsRootUpstreamHost, {
                direction,
                orientation,
                hasControlledValue: true,
                value: 0,
                onValueChange: handleChange,
                onKeyDown: handleKeyDown,
                tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
              });
              await flushMicrotasks();

              const [firstTab] = screen.getAllByRole('tab');

              await user.keyboard('[Tab]');
              expect(firstTab).toHaveFocus();

              await user.keyboard(`{${modifierKey}>}{${nextItemKey}}`);
              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(2);

              await user.keyboard(`{${modifierKey}>}{${previousItemKey}}`);
              expect(firstTab).toHaveFocus();
              expect(handleChange.mock.calls.length).toBe(0);
              expect(handleKeyDown.mock.calls.length).toBe(4);
            },
          );
        });
      },
    );

    describe('when focus is on a tab regardless of orientation', () => {
      describe('Home', () => {
        it('when `activateOnFocus = false`, moves focus to the first tab without activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          render(TabsRootUpstreamHost, {
            hasControlledValue: true,
            value: 2,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await flushMicrotasks();

          const [firstTab, , lastTab] = screen.getAllByRole('tab');
          lastTab.focus();

          await fireEvent.keyDown(lastTab, { key: 'Home' });
          await flushMicrotasks();

          expect(firstTab).toHaveFocus();
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('when `activateOnFocus = true`, moves focus to the first tab while activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          render(TabsRootUpstreamHost, {
            hasControlledValue: true,
            value: 2,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await flushMicrotasks();

          const [firstTab, , lastTab] = screen.getAllByRole('tab');
          lastTab.focus();

          await fireEvent.keyDown(lastTab, { key: 'Home' });
          await flushMicrotasks();

          expect(firstTab).toHaveFocus();
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it.each([{ activateOnFocus: false }, { activateOnFocus: true }])(
          'when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it',
          async ({ activateOnFocus: activateOnFocusProp }) => {
            const handleChange = vi.fn();
            const handleKeyDown = vi.fn();

            render(TabsRootUpstreamHost, {
              hasControlledValue: true,
              value: 2,
              onValueChange: handleChange,
              activateOnFocus: activateOnFocusProp,
              onKeyDown: handleKeyDown,
              tabs: [{ value: 0, disabled: true }, { value: 1 }, { value: 2 }],
            });
            await flushMicrotasks();

            const [disabledTab, , lastTab] = screen.getAllByRole('tab');
            lastTab.focus();

            await fireEvent.keyDown(lastTab, { key: 'Home' });
            await flushMicrotasks();

            expect(disabledTab).toHaveFocus();
            expect(handleChange.mock.calls.length).toBe(0);
            expect(handleKeyDown.mock.calls.length).toBe(1);
            expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
          },
        );
      });

      describe('End', () => {
        it('when `activateOnFocus = false`, moves focus to the last tab without activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          render(TabsRootUpstreamHost, {
            hasControlledValue: true,
            value: 0,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await flushMicrotasks();

          const [firstTab, , lastTab] = screen.getAllByRole('tab');
          firstTab.focus();

          await fireEvent.keyDown(firstTab, { key: 'End' });
          await flushMicrotasks();

          expect(lastTab).toHaveFocus();
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('when `activateOnFocus = true`, moves focus to the last tab while activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          render(TabsRootUpstreamHost, {
            hasControlledValue: true,
            value: 0,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await flushMicrotasks();

          const [firstTab, , lastTab] = screen.getAllByRole('tab');
          firstTab.focus();

          await fireEvent.keyDown(firstTab, { key: 'End' });
          await flushMicrotasks();

          expect(lastTab).toHaveFocus();
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(2);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it.each([{ activateOnFocus: false }, { activateOnFocus: true }])(
          'when `activateOnFocus = $activateOnFocus`, moves focus to a disabled tab without activating it',
          async ({ activateOnFocus: activateOnFocusProp }) => {
            const handleChange = vi.fn();
            const handleKeyDown = vi.fn();

            render(TabsRootUpstreamHost, {
              hasControlledValue: true,
              value: 0,
              onValueChange: handleChange,
              activateOnFocus: activateOnFocusProp,
              onKeyDown: handleKeyDown,
              tabs: [{ value: 0 }, { value: 1 }, { value: 2, disabled: true }],
            });
            await flushMicrotasks();

            const [firstTab, , disabledTab] = screen.getAllByRole('tab');
            firstTab.focus();

            await fireEvent.keyDown(firstTab, { key: 'End' });
            await flushMicrotasks();

            expect(disabledTab).toHaveFocus();
            expect(handleChange.mock.calls.length).toBe(0);
            expect(handleKeyDown.mock.calls.length).toBe(1);
            expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
          },
        );
      });
    });

    it('should allow to focus first tab when there are no active tabs', async () => {
      render(TabsRootUpstreamHost, {
        hasDefaultValue: true,
        defaultValue: 0,
        tabs: [{ value: 0 }, { value: 1 }],
      });
      await flushMicrotasks();

      expect(screen.getAllByRole('tab').map((tab) => tab.getAttribute('tabindex'))).toEqual([
        '0',
        '-1',
      ]);
    });
  });

  describe('nested tabs', () => {
    it('keeps a nested root independent from the one hosting its panel', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, { mode: 'nested' });
      await flushMicrotasks();

      const [outerTab1, outerTab2] = within(screen.getByTestId('outer-list')).getAllByRole('tab');
      const [innerTab1, innerTab2] = within(screen.getByTestId('inner-list')).getAllByRole('tab');

      const outerPanel1 = screen.getByTestId('outer-panel-1');
      const innerPanel1 = screen.getByText('Inner panel 1');

      expect(outerTab1).toHaveAttribute('aria-controls', outerPanel1.id);
      expect(innerTab1).toHaveAttribute('aria-controls', innerPanel1.id);
      expect(innerPanel1).toHaveAttribute('aria-labelledby', innerTab1.id);

      innerTab1.focus();
      await user.keyboard('{ArrowRight}');

      expect(innerTab2).toHaveFocus();
      expect(innerTab2).toHaveAttribute('aria-selected', 'false');

      await user.keyboard('{Enter}');

      expect(innerTab2).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByText('Inner panel 2')).not.toHaveAttribute('hidden');
      expect(outerTab1).toHaveAttribute('aria-selected', 'true');
      expect(outerTab2).toHaveAttribute('aria-selected', 'false');

      await user.click(outerTab2);

      expect(screen.queryByTestId('inner-list')).toBe(null);
      expect(screen.getByText('Outer panel 2')).not.toHaveAttribute('hidden');
    });
  });

  describe('popups', () => {
    it('works inside Popover', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, { mode: 'popover' });

      const trigger = screen.getByRole('button', { name: 'Open' });
      await user.click(trigger);

      const tab1 = screen.getByRole('tab', { name: 'Overview' });
      await waitFor(() => {
        expect(tab1).toHaveFocus();
      });

      await user.keyboard('{ArrowRight}');

      const tab2 = screen.getByRole('tab', { name: 'Projects' });
      await waitFor(() => {
        expect(tab2).toHaveFocus();
      });
    });

    it('works inside Dialog', async () => {
      const user = userEvent.setup();
      render(TabsRootUpstreamHost, { mode: 'dialog' });

      const trigger = screen.getByRole('button', { name: 'Open' });
      await user.click(trigger);

      const tab1 = screen.getByRole('tab', { name: 'Overview' });
      await waitFor(() => {
        expect(tab1).toHaveFocus();
      });
      await user.keyboard('{ArrowRight}');

      const tab2 = screen.getByRole('tab', { name: 'Projects' });
      await waitFor(() => {
        expect(tab2).toHaveFocus();
      });
    });
  });

  describe('highlight synchronization on external value change relative to focus', () => {
    it.each([true, false])(
      'keeps controlled async activation and focus aligned with activateOnFocus=%s',
      async (activateOnFocus) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(TabsRootUpstreamHost, {
          mode: 'async-controlled',
          activateOnFocus,
          onAsyncValueChange: onValueChange,
        });
        await flushMicrotasks();

        const [firstTab, disabledTab, thirdTab] = screen.getAllByRole('tab');

        firstTab.focus();
        await user.keyboard('{ArrowRight}');
        expect(disabledTab).toHaveFocus();
        expect(firstTab).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{ArrowRight}');
        expect(thirdTab).toHaveFocus();

        expect(onValueChange.mock.calls).toEqual(activateOnFocus ? [[2]] : []);
        if (!activateOnFocus) {
          await user.keyboard('{Enter}');
        }

        await waitFor(() => expect(thirdTab).toHaveAttribute('aria-selected', 'true'));
        expect(thirdTab).toHaveFocus();
        expect(onValueChange).toHaveBeenCalledWith(2);
      },
    );

    it('when focus is outside the tablist, highlight follows the new active tab (tabIndex=0 moves)', async () => {
      const { rerender } = render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        activateOnFocus: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      const [firstTab, secondTab, thirdTab] = screen.getAllByRole('tab');

      expect(firstTab.tabIndex).toBe(0);

      await rerender({
        hasControlledValue: true,
        value: 2,
        activateOnFocus: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      expect(firstTab.tabIndex).toBe(-1);
      expect(secondTab.tabIndex).toBe(-1);
      expect(thirdTab.tabIndex).toBe(0);

      await rerender({
        hasControlledValue: true,
        value: 1,
        activateOnFocus: false,
        tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
      });
      await flushMicrotasks();

      expect(firstTab.tabIndex).toBe(-1);
      expect(secondTab.tabIndex).toBe(0);
      expect(thirdTab.tabIndex).toBe(-1);
    });

    it('when focus is inside the tablist, highlight stays put on external change and arrow keys continue from the focused tab', async () => {
      const { rerender } = render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        activateOnFocus: false,
        tabs: [
          { value: 0, label: 'Tab 1' },
          { value: 1, label: 'Tab 2' },
          { value: 2, label: 'Tab 3' },
        ],
      });
      await flushMicrotasks();

      const [firstTab, secondTab, thirdTab] = screen.getAllByRole('tab');

      firstTab.focus();
      expect(firstTab).toHaveProperty('tabIndex', 0);

      await rerender({
        hasControlledValue: true,
        value: 2,
        activateOnFocus: false,
        tabs: [
          { value: 0, label: 'Tab 1' },
          { value: 1, label: 'Tab 2' },
          { value: 2, label: 'Tab 3' },
        ],
      });
      await flushMicrotasks();

      expect(firstTab.tabIndex).toBe(0);
      expect(secondTab.tabIndex).toBe(-1);
      expect(thirdTab.tabIndex).toBe(-1);
      expect(firstTab).toHaveAttribute('aria-selected', 'false');
      expect(thirdTab).toHaveAttribute('aria-selected', 'true');

      await fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(secondTab).toHaveFocus();
      expect(thirdTab).toHaveAttribute('aria-selected', 'true');
      expect(secondTab).toHaveAttribute('aria-selected', 'false');
    });
  });
});
