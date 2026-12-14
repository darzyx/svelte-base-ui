import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import AccordionItemUpstreamHost from './__fixtures__/AccordionItemUpstreamHost.svelte';

describe('<Accordion.Item /> (browser)', () => {
  describe('state', () => {
    it('does not report hidden=true after the item has started opening', async () => {
      const renderSpy = vi.fn();
      const screen = await render(AccordionItemUpstreamHost, {
        onState: renderSpy,
      });

      await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

      expect(
        renderSpy.mock.calls.some(([state]) => state.open === true && state.hidden === true),
      ).toBe(false);
    });
  });
});
