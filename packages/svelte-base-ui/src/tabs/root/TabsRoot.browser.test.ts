import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import type { TabsRootChangeEventDetails, TabsTabValue } from '../types.js';
import TabsRootUpstreamHost from './__fixtures__/TabsRootUpstreamHost.svelte';

function waitForAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function waitForSettledPanelTransitions(): Promise<void> {
  await Promise.resolve();
  await waitForAnimationFrame();
  await waitForAnimationFrame();
}

function getFirstPanelRenderStateByValue(
  panelRenderMock: ReturnType<typeof vi.fn>,
  value: TabsTabValue,
) {
  return panelRenderMock.mock.calls.find(([state]) => state.value === value)?.[0];
}

function dispatchKeyDown(target: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('<Tabs.Root /> (browser)', () => {
  describe('prop: onValueChange', () => {
    it('should call onValueChange when clicking', async () => {
      const handleChange = vi.fn();

      await render(TabsRootUpstreamHost, {
        hasControlledValue: true,
        value: 0,
        onValueChange: handleChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
      });

      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      await expect.poll(() => tabs[0].getBoundingClientRect().width).toBeGreaterThan(0);

      tabs[1].click();
      await Promise.resolve();

      expect(handleChange.mock.calls.length).toBe(1);
      expect(handleChange.mock.calls[0][0]).toBe(1);
      expect(handleChange.mock.calls[0][1].activationDirection).toBe('right');
    });
  });

  describe('keyboard navigation when focus is on a tab (horizontal rtl)', () => {
    const orientation = 'horizontal' as const;
    const direction = 'rtl' as const;
    const previousItemKey = 'ArrowRight';
    const nextItemKey = 'ArrowLeft';

    describe('ArrowRight', () => {
      describe('with `activateOnFocus = false`', () => {
        it('moves focus to the last tab without activating it if focus is on the first tab', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 0,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, , lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          firstTab.focus();
          dispatchKeyDown(firstTab, previousItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(lastTab);
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to the previous tab without activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 1,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, secondTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          secondTab.focus();
          dispatchKeyDown(secondTab, previousItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(firstTab);
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to a disabled tab without activating it', async () => {
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 2,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
          });
          await Promise.resolve();

          const [, disabledTab, lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          lastTab.focus();
          dispatchKeyDown(lastTab, previousItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(disabledTab);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });
      });

      describe('with `activateOnFocus = true`', () => {
        it('moves focus to the last tab while activating it if focus is on the first tab', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 0,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, , lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          firstTab.focus();
          dispatchKeyDown(firstTab, previousItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(lastTab);
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(2);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to the previous tab while activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 1,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, secondTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          secondTab.focus();
          dispatchKeyDown(secondTab, previousItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(firstTab);
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });
      });

      it('moves focus to a disabled tab without activating it', async () => {
        const handleKeyDown = vi.fn();

        await render(TabsRootUpstreamHost, {
          direction,
          orientation,
          hasControlledValue: true,
          value: 2,
          onKeyDown: handleKeyDown,
          tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
        });
        await Promise.resolve();

        const [, disabledTab, lastTab] = Array.from(
          document.querySelectorAll<HTMLElement>('[role="tab"]'),
        );
        lastTab.focus();
        dispatchKeyDown(lastTab, previousItemKey);
        await Promise.resolve();

        expect(document.activeElement).toBe(disabledTab);
        expect(handleKeyDown.mock.calls.length).toBe(1);
        expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
      });
    });

    describe('ArrowLeft', () => {
      describe('with `activateOnFocus = false`', () => {
        it('moves focus to the first tab without activating it if focus is on the last tab', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 2,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, , lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          lastTab.focus();
          dispatchKeyDown(lastTab, nextItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(firstTab);
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to the next tab without activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 1,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [, secondTab, lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          secondTab.focus();
          dispatchKeyDown(secondTab, nextItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(lastTab);
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to a disabled tab without activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 0,
            onValueChange: handleChange,
            activateOnFocus: false,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, disabledTab, thirdTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          firstTab.focus();
          dispatchKeyDown(firstTab, nextItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(disabledTab);
          expect(handleChange.mock.calls.length).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);

          dispatchKeyDown(disabledTab, nextItemKey);
          await Promise.resolve();
          expect(document.activeElement).toBe(thirdTab);
        });
      });

      describe('with `activateOnFocus = true`', () => {
        it('moves focus to the first tab while activating it if focus is on the last tab', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 2,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [firstTab, , lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          lastTab.focus();
          dispatchKeyDown(lastTab, nextItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(firstTab);
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(0);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });

        it('moves focus to the next tab while activating it', async () => {
          const handleChange = vi.fn();
          const handleKeyDown = vi.fn();

          await render(TabsRootUpstreamHost, {
            direction,
            orientation,
            hasControlledValue: true,
            value: 1,
            onValueChange: handleChange,
            activateOnFocus: true,
            onKeyDown: handleKeyDown,
            tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
          });
          await Promise.resolve();

          const [, secondTab, lastTab] = Array.from(
            document.querySelectorAll<HTMLElement>('[role="tab"]'),
          );
          secondTab.focus();
          dispatchKeyDown(secondTab, nextItemKey);
          await Promise.resolve();

          expect(document.activeElement).toBe(lastTab);
          expect(handleChange.mock.calls.length).toBe(1);
          expect(handleChange.mock.calls[0][0]).toBe(2);
          expect(handleKeyDown.mock.calls.length).toBe(1);
          expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);
        });
      });

      it('moves focus to a disabled tab without activating it', async () => {
        const handleChange = vi.fn();
        const handleKeyDown = vi.fn();

        await render(TabsRootUpstreamHost, {
          direction,
          orientation,
          hasControlledValue: true,
          value: 0,
          onValueChange: handleChange,
          onKeyDown: handleKeyDown,
          tabs: [{ value: 0 }, { value: 1, disabled: true }, { value: 2 }],
        });
        await Promise.resolve();

        const [firstTab, disabledTab, thirdTab] = Array.from(
          document.querySelectorAll<HTMLElement>('[role="tab"]'),
        );
        firstTab.focus();
        dispatchKeyDown(firstTab, nextItemKey);
        await Promise.resolve();

        expect(document.activeElement).toBe(disabledTab);
        expect(handleChange.mock.calls.length).toBe(0);
        expect(handleKeyDown.mock.calls.length).toBe(1);
        expect(handleKeyDown.mock.calls[0][0]).toHaveProperty('defaultPrevented', true);

        dispatchKeyDown(disabledTab, nextItemKey);
        await Promise.resolve();
        expect(document.activeElement).toBe(thirdTab);
      });
    });

    describe('modifier keys', () => {
      it.each([
        { modifierKey: 'Shift', prop: 'shiftKey' },
        { modifierKey: 'Control', prop: 'ctrlKey' },
        { modifierKey: 'Alt', prop: 'altKey' },
        { modifierKey: 'Meta', prop: 'metaKey' },
      ])('does not move focus when modifier key: $modifierKey is pressed', async ({ prop }) => {
        const handleChange = vi.fn();
        const handleKeyDown = vi.fn();
        await render(TabsRootUpstreamHost, {
          direction,
          orientation,
          hasControlledValue: true,
          value: 0,
          onValueChange: handleChange,
          onKeyDown: handleKeyDown,
          tabs: [{ value: 0 }, { value: 1 }, { value: 2 }],
        });
        await Promise.resolve();

        const [firstTab] = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
        firstTab.focus();
        expect(document.activeElement).toBe(firstTab);

        firstTab.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: nextItemKey,
            [prop]: true,
            bubbles: true,
            cancelable: true,
          }),
        );
        expect(document.activeElement).toBe(firstTab);
        expect(handleChange.mock.calls.length).toBe(0);

        firstTab.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: previousItemKey,
            [prop]: true,
            bubbles: true,
            cancelable: true,
          }),
        );
        expect(document.activeElement).toBe(firstTab);
        expect(handleChange.mock.calls.length).toBe(0);
        expect(handleKeyDown.mock.calls.length).toBe(2);
      });
    });
  });

  describe('activation direction', () => {
    it('should set the `data-activation-direction` attribute on the tabs root with orientation=horizontal', async () => {
      const panelRenderMock = vi.fn();
      const screen = await render(TabsRootUpstreamHost, {
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
        panels: [{ value: 0 }, { value: 1 }],
        onPanelRender: panelRenderMock,
      });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      const [tab1, tab2] = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));

      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      await userEvent.click(tab2);

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 1))
        .toEqual(expect.objectContaining({ value: 1, tabActivationDirection: 'right' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');

      await waitForSettledPanelTransitions();
      panelRenderMock.mockClear();

      await userEvent.click(tab1);

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 0))
        .toEqual(expect.objectContaining({ value: 0, tabActivationDirection: 'left' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'left');
    });

    it('should set the `data-activation-direction` attribute on the tabs root with orientation=vertical', async () => {
      const panelRenderMock = vi.fn();
      const screen = await render(TabsRootUpstreamHost, {
        orientation: 'vertical',
        tabs: [
          { value: 0, label: 'Tab 0', style: { display: 'block' } },
          { value: 1, label: 'Tab 1', style: { display: 'block' } },
        ],
        panels: [{ value: 0 }, { value: 1 }],
        onPanelRender: panelRenderMock,
      });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      const [tab1, tab2] = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));

      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      await userEvent.click(tab2);

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 1))
        .toEqual(expect.objectContaining({ value: 1, tabActivationDirection: 'down' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'down');

      await waitForSettledPanelTransitions();
      panelRenderMock.mockClear();

      await userEvent.click(tab1);

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 0))
        .toEqual(expect.objectContaining({ value: 0, tabActivationDirection: 'up' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'up');
    });

    it('should update `data-activation-direction` on programmatic value changes with orientation=horizontal', async () => {
      const panelRenderMock = vi.fn();
      const props = {
        hasControlledValue: true,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
        panels: [{ value: 0 }, { value: 1 }],
        onPanelRender: panelRenderMock,
      };
      const screen = await render(TabsRootUpstreamHost, { ...props, value: 0 });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      expect(tabs[0]).toHaveAttribute('data-activation-direction', 'none');

      await screen.rerender({ ...props, value: 1 });

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 1))
        .toEqual(expect.objectContaining({ value: 1, tabActivationDirection: 'right' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
      expect(tabs[1]).toHaveAttribute('data-activation-direction', 'right');

      panelRenderMock.mockClear();

      await screen.rerender({ ...props, value: 0 });

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 0))
        .toEqual(expect.objectContaining({ value: 0, tabActivationDirection: 'left' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'left');
      expect(tabs[0]).toHaveAttribute('data-activation-direction', 'left');
    });

    it('should update `data-activation-direction` on programmatic value changes with orientation=vertical', async () => {
      const panelRenderMock = vi.fn();
      const props = {
        hasControlledValue: true,
        orientation: 'vertical' as const,
        tabs: [
          { value: 0, label: 'Tab 0', style: { display: 'block' } },
          { value: 1, label: 'Tab 1', style: { display: 'block' } },
        ],
        panels: [{ value: 0 }, { value: 1 }],
        onPanelRender: panelRenderMock,
      };
      const screen = await render(TabsRootUpstreamHost, { ...props, value: 0 });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      expect(tabs[0]).toHaveAttribute('data-activation-direction', 'none');

      await screen.rerender({ ...props, value: 1 });

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 1))
        .toEqual(expect.objectContaining({ value: 1, tabActivationDirection: 'down' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'down');
      expect(tabs[1]).toHaveAttribute('data-activation-direction', 'down');

      panelRenderMock.mockClear();

      await screen.rerender({ ...props, value: 0 });

      await expect
        .poll(() => getFirstPanelRenderStateByValue(panelRenderMock, 0))
        .toEqual(expect.objectContaining({ value: 0, tabActivationDirection: 'up' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'up');
      expect(tabs[0]).toHaveAttribute('data-activation-direction', 'up');
    });

    it('keeps activation direction none after automatic disabled fallback', async () => {
      const panels = [
        { value: 0, label: 'Panel 0' },
        { value: 1, label: 'Panel 1' },
      ];
      const screen = await render(TabsRootUpstreamHost, {
        mode: 'toggle-disable-first',
        disableFirst: false,
        panels,
      });

      await screen.rerender({
        mode: 'toggle-disable-first',
        disableFirst: true,
        panels,
      });

      const tabs = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));
      await expect.poll(() => tabs[1].getAttribute('aria-selected')).toBe('true');
      await expect
        .element(screen.getByTestId('root'))
        .toHaveAttribute('data-activation-direction', 'none');
    });

    it('resets `data-activation-direction` when the selection is cleared and restored', async () => {
      const baseProps = {
        hasControlledValue: true,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
        withIndicator: true,
      };
      const screen = await render(TabsRootUpstreamHost, { ...baseProps, value: 0 });
      await Promise.resolve();

      const root = screen.getByTestId('root');

      await screen.rerender({ ...baseProps, value: 1 });
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');

      await screen.rerender({ ...baseProps, value: null });
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      expect(document.querySelector('[data-testid="indicator"]')).toBe(null);

      await screen.rerender({ ...baseProps, value: 0 });
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');
      expect(document.querySelector('[data-testid="indicator"]')).not.toBe(null);
    });

    it('should update `data-activation-direction` on programmatic change after a canceled click', async () => {
      const onValueChange = (_value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => {
        eventDetails.cancel();
      };
      const baseProps = {
        hasControlledValue: true,
        onValueChange,
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
        panels: [{ value: 0 }, { value: 1 }],
      };
      const screen = await render(TabsRootUpstreamHost, { ...baseProps, value: 0 });
      await Promise.resolve();

      const root = screen.getByTestId('root');
      const [, tab2] = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));

      await userEvent.click(tab2);
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');

      await screen.rerender({ ...baseProps, value: 1 });
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
    });

    it('should update `data-activation-direction` on programmatic change after a controlled parent ignores click', async () => {
      const baseProps = {
        hasControlledValue: true,
        onValueChange: () => {},
        tabs: [
          { value: 0, label: 'Tab 0' },
          { value: 1, label: 'Tab 1' },
        ],
        panels: [{ value: 0 }, { value: 1 }],
      };
      const screen = await render(TabsRootUpstreamHost, { ...baseProps, value: 0 });
      await Promise.resolve();

      const root = screen.getByTestId('root');
      const [, tab2] = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]'));

      await userEvent.click(tab2);

      await screen.rerender({ ...baseProps, value: 1 });
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
    });

    it('should compute correct direction when adding and selecting a new tab in one controlled update', async () => {
      const panelRenderMock = vi.fn();
      const screen = await render(TabsRootUpstreamHost, {
        mode: 'dynamic-add-select',
        dynamicInitialTabs: [0, 1],
        dynamicInitialValue: 0,
        dynamicNextTabs: [0, 1, 2],
        dynamicNextValue: 2,
        onPanelRender: panelRenderMock,
      });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');

      await userEvent.click(screen.getByText('Add and Select'));

      await expect
        .poll(() => panelRenderMock.mock.calls.find(([state]) => state.value === 2)?.[0])
        .toEqual(expect.objectContaining({ value: 2, tabActivationDirection: 'right' }));
      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
    });

    it('should compute correct direction on final render when adding and selecting a new tab in one controlled update with out of order string values', async () => {
      const panelRenderMock = vi.fn();
      const screen = await render(TabsRootUpstreamHost, {
        mode: 'dynamic-add-select',
        dynamicInitialTabs: ['Overview', 'Projects'],
        dynamicInitialValue: 'Overview',
        dynamicNextTabs: ['Overview', 'Projects', 'Account'],
        dynamicNextValue: 'Account',
        onPanelRender: panelRenderMock,
      });
      await Promise.resolve();
      panelRenderMock.mockClear();

      const root = screen.getByTestId('root');
      await expect.element(root).toHaveAttribute('data-activation-direction', 'none');

      await userEvent.click(screen.getByText('Add and Select'));

      await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
      await expect
        .poll(() => panelRenderMock.mock.calls.at(-1)?.[0])
        .toEqual(expect.objectContaining({ tabActivationDirection: 'right' }));
    });
  });
});
