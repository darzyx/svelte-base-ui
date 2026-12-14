import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { REASONS } from '../../internals/reasons.js';
import AccordionRootUpstreamHost from './__fixtures__/AccordionRootUpstreamHost.svelte';

const PANEL_CONTENT_1 = 'Panel contents 1';
const PANEL_CONTENT_2 = 'Panel contents 2';

describe('<Accordion.Root /> (browser)', () => {
  describe('uncontrolled', () => {
    it('open state', async () => {
      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'uncontrolled-open',
      });

      const trigger = screen.getByRole('button');

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT_1).query()).toBe(null);

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(trigger).toHaveAttribute('data-panel-open');
      await expect.element(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
      await expect.element(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.poll(() => screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
    });
  });

  describe('controlled', () => {
    it('open state', async () => {
      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'controlled-open',
        value: [],
      });

      const trigger = screen.getByRole('button');

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT_1).query()).toBe(null);

      await screen.rerender({ scenario: 'controlled-open', value: [0] });

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(trigger).toHaveAttribute('data-panel-open');
      await expect.element(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
      await expect.element(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

      await screen.rerender({ scenario: 'controlled-open', value: [] });

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.poll(() => screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
    });
  });

  describe('keyboard interactions', () => {
    it.each([
      { triggerKind: 'interactive', isNativeButton: true, key: 'Enter' },
      { triggerKind: 'interactive', isNativeButton: true, key: ' ' },
      { triggerKind: 'non-interactive', isNativeButton: false, key: 'Enter' },
      { triggerKind: 'non-interactive', isNativeButton: false, key: ' ' },
    ])(
      'key: $key toggles the Accordion open state with $triggerKind triggers',
      async ({ isNativeButton, key }) => {
        const screen = await render(AccordionRootUpstreamHost, {
          scenario: 'keyboard-toggle',
          isNativeButton,
        });

        const trigger = screen.getByRole('button');

        await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText(PANEL_CONTENT_1).query()).toBe(null);

        await userEvent.keyboard('{Tab}');
        await expect.element(trigger).toHaveFocus();
        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect.element(trigger).toHaveAttribute('data-panel-open');
        await expect.element(screen.getByText(PANEL_CONTENT_1)).toBeVisible();
        await expect.element(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect.poll(() => screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
      },
    );
  });

  describe('prop: multiple', () => {
    it('multiple items can be open when `multiple = true`', async () => {
      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'multiple-true',
      });

      const [trigger1, trigger2] = screen.getByRole('button').all();

      await expect.element(trigger1).not.toHaveAttribute('data-panel-open');
      await expect.element(trigger2).not.toHaveAttribute('data-panel-open');
      expect(screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
      expect(screen.getByText(PANEL_CONTENT_2).query()).toBe(null);

      await userEvent.click(trigger1);
      await userEvent.click(trigger2);

      await expect.element(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
      await expect.element(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
      await expect.element(trigger1).toHaveAttribute('data-panel-open');
      await expect.element(trigger2).toHaveAttribute('data-panel-open');

      await userEvent.click(trigger1);

      await expect.poll(() => screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
      await expect.element(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
      await expect.element(trigger1).not.toHaveAttribute('data-panel-open');
      await expect.element(trigger2).toHaveAttribute('data-panel-open');
    });

    it('when false only one item can be open', async () => {
      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'multiple-false',
      });

      const [trigger1, trigger2] = screen.getByRole('button').all();

      expect(screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
      expect(screen.getByText(PANEL_CONTENT_2).query()).toBe(null);
      await expect.element(trigger1).not.toHaveAttribute('data-panel-open');
      await expect.element(trigger2).not.toHaveAttribute('data-panel-open');

      await userEvent.click(trigger1);

      await expect.element(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
      await expect.element(trigger1).toHaveAttribute('data-panel-open');

      await userEvent.click(trigger2);

      await expect.element(screen.getByText(PANEL_CONTENT_2)).toHaveAttribute('data-open');
      await expect.element(trigger2).toHaveAttribute('data-panel-open');
      await expect.poll(() => screen.getByText(PANEL_CONTENT_1).query()).toBe(null);
      await expect.element(trigger1).not.toHaveAttribute('data-panel-open');
    });
  });

  describe('prop: onValueChange', () => {
    it('default item value', async () => {
      const onValueChange = vi.fn();

      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'on-value-change-default',
        onValueChange,
      });

      const [trigger1, trigger2] = screen.getByRole('button').all();

      expect(onValueChange.mock.calls.length).toBe(0);

      await userEvent.click(trigger1);

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.lastCall?.[0]).toEqual([0]);
      expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
      expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe('base-ui');

      (trigger2.element() as HTMLElement).focus();
      flushSync();
      await userEvent.keyboard(' ');

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.lastCall?.[0]).toEqual([0, 1]);
      expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
      expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe('base-ui');
    });

    it('custom item value', async () => {
      const onValueChange = vi.fn();

      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'on-value-change-custom',
        onValueChange,
      });

      const [trigger1, trigger2] = screen.getByRole('button').all();

      expect(onValueChange.mock.calls.length).toBe(0);

      await userEvent.click(trigger2);

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0][0]).toEqual(['two']);

      await userEvent.click(trigger1);

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[1][0]).toEqual(['two', 'one']);
    });

    it('`multiple` is false', async () => {
      const onValueChange = vi.fn();

      const screen = await render(AccordionRootUpstreamHost, {
        scenario: 'on-value-change-single',
        onValueChange,
      });

      const [trigger1, trigger2] = screen.getByRole('button').all();

      expect(onValueChange.mock.calls.length).toBe(0);

      await userEvent.click(trigger1);

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0][0]).toEqual(['one']);

      await userEvent.click(trigger2);

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[1][0]).toEqual(['two']);
    });
  });
});
