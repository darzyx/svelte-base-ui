import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import TabsPanelUpstreamHost from './__fixtures__/TabsPanelUpstreamHost.svelte';

describe('<Tabs.Panel /> (browser)', () => {
  describe('animations', () => {
    afterEach(() => {
      (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = true;
    });

    it('triggers enter animation via data-starting-style when mounting', async () => {
      (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = false;

      let transitionFinished = false;
      const notifyTransitionFinished = () => {
        transitionFinished = true;
      };

      const screen = await render(TabsPanelUpstreamHost, {
        mode: 'enter-anim',
        onTransitionEnd: notifyTransitionFinished,
      });

      expect(document.querySelector('[data-testid="panel-two"]')).toBeNull();

      await userEvent.click(screen.getByRole('tab', { name: 'Two' }));

      await expect.poll(() => transitionFinished).toBe(true);
      expect(document.querySelector('[data-testid="panel-two"]')).not.toBeNull();
    });

    it('applies data-ending-style before unmount', async () => {
      (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = false;

      const screen = await render(TabsPanelUpstreamHost, {
        mode: 'exit-anim',
      });

      expect(document.querySelector('[data-testid="panel-one"]')).not.toBeNull();

      (screen.getByRole('tab', { name: 'Two' }).element() as HTMLElement).click();

      await expect
        .poll(() =>
          document.querySelector('[data-testid="panel-one"]')?.hasAttribute('data-ending-style'),
        )
        .toBe(true);

      await expect.poll(() => document.querySelector('[data-testid="panel-one"]')).toBeNull();
    });
  });
});
