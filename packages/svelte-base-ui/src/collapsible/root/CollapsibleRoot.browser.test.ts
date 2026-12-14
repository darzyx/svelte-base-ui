import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import CollapsibleRootUpstreamHost from './__fixtures__/CollapsibleRootUpstreamHost.svelte';

const PANEL_CONTENT = 'This is panel content';

describe('<Collapsible.Root /> (browser)', () => {
  describe('open state', () => {
    it('controlled trigger presses request open and close state changes', async () => {
      const screen = await render(CollapsibleRootUpstreamHost, {
        scenario: 'controlled-trigger',
      });

      const trigger = screen.getByRole('button', { name: 'trigger' });

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText(PANEL_CONTENT).query()).not.toBe(null);

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.poll(() => screen.getByText(PANEL_CONTENT).query()).toBe(null);
    });

    it('does not change controlled open state without an external update', async () => {
      const handleOpenChange = vi.fn();
      const screen = await render(CollapsibleRootUpstreamHost, {
        scenario: 'controlled-locked',
        onOpenChange: handleOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'trigger' });
      await userEvent.click(trigger);

      expect(handleOpenChange).toHaveBeenCalledOnce();
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);
    });

    it('controlled mode', async () => {
      const screen = await render(CollapsibleRootUpstreamHost, {
        scenario: 'controlled-external',
      });

      const externalTrigger = screen.getByRole('button', { name: 'toggle' });
      const trigger = screen.getByRole('button', { name: 'trigger' });

      await expect.element(trigger).not.toHaveAttribute('aria-controls');
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);

      await userEvent.click(externalTrigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(trigger).toHaveAttribute('aria-controls');
      await expect.element(screen.getByText(PANEL_CONTENT)).toBeVisible();
      await expect.element(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');
      await expect.element(trigger).toHaveAttribute('data-panel-open');

      await userEvent.click(externalTrigger);

      await expect.element(trigger).not.toHaveAttribute('aria-controls');
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.poll(() => screen.getByText(PANEL_CONTENT).query()).toBe(null);
    });

    it('uncontrolled mode', async () => {
      const screen = await render(CollapsibleRootUpstreamHost, {
        scenario: 'uncontrolled',
      });

      const trigger = screen.getByRole('button');

      await expect.element(trigger).not.toHaveAttribute('aria-controls');
      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.element(trigger).toHaveAttribute('aria-controls');
      await expect.element(screen.getByText(PANEL_CONTENT)).toBeVisible();
      await expect.element(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');
      await expect.element(trigger).toHaveAttribute('data-panel-open');

      await userEvent.click(trigger);

      await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect.element(trigger).not.toHaveAttribute('aria-controls');
      await expect.element(trigger).not.toHaveAttribute('data-panel-open');
      await expect.poll(() => screen.getByText(PANEL_CONTENT).query()).toBe(null);
    });
  });

  describe('keyboard interactions', () => {
    it.each([{ key: 'Enter' }, { key: ' ' }])(
      'key: $key does not toggle or call onOpenChange when disabled',
      async ({ key }) => {
        const handleOpenChange = vi.fn();
        const screen = await render(CollapsibleRootUpstreamHost, {
          scenario: 'keyboard-disabled',
          onOpenChange: handleOpenChange,
        });

        const trigger = screen.getByRole('button');

        await userEvent.keyboard('{Tab}');
        await expect.element(trigger).not.toHaveFocus();

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        expect(handleOpenChange).not.toHaveBeenCalled();
        await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);
      },
    );

    it.each([{ key: 'Enter' }, { key: ' ' }])(
      'key: $key should toggle the Collapsible',
      async ({ key }) => {
        const screen = await render(CollapsibleRootUpstreamHost, {
          scenario: 'keyboard-toggle',
        });

        const trigger = screen.getByRole('button');

        await expect.element(trigger).not.toHaveAttribute('aria-controls');
        await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText(PANEL_CONTENT).query()).toBe(null);

        await userEvent.keyboard('{Tab}');
        await expect.element(trigger).toHaveFocus();
        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(trigger).toHaveAttribute('aria-controls');
        await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect.element(trigger).toHaveAttribute('data-panel-open');
        await expect.element(screen.getByText(PANEL_CONTENT)).toBeVisible();
        await expect.element(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(trigger).not.toHaveAttribute('aria-controls');
        await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect.element(trigger).not.toHaveAttribute('data-panel-open');
        await expect.poll(() => screen.getByText(PANEL_CONTENT).query()).toBe(null);
      },
    );
  });
});
