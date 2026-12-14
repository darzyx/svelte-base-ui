import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import AccordionPanelUpstreamHost from './__fixtures__/AccordionPanelUpstreamHost.svelte';

describe('<Accordion.Panel /> (browser)', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    for (const fn of cleanups.splice(0)) {
      fn();
    }
  });

  describe('CSS transitions', () => {
    it('keeps the closing panel visible until its exit transition completes when switching items', async () => {
      const styleEl = document.createElement('style');
      styleEl.textContent = `
        .transition-test-panel {
          overflow: hidden;
          height: var(--accordion-panel-height);
          transition: height 300ms linear;
        }
        .transition-test-panel[data-starting-style],
        .transition-test-panel[data-ending-style] {
          height: 0;
        }
      `;
      document.head.appendChild(styleEl);
      cleanups.push(() => styleEl.remove());

      const screen = await render(AccordionPanelUpstreamHost, {
        scenario: 'switch-exit-transition',
      });

      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
      const panel1 = screen.getByTestId('panel-1').element() as HTMLElement;
      const panel2 = screen.getByTestId('panel-2').element() as HTMLElement;

      await expect
        .poll(() => panel1.style.getPropertyValue('--accordion-panel-height'))
        .toBe('auto');
      expect(panel1).toHaveAttribute('data-open');

      await userEvent.click(trigger2);

      await expect
        .poll(() => ({
          panel1EndingStyle: panel1.hasAttribute('data-ending-style'),
          panel1Hidden: panel1.hasAttribute('hidden'),
          panel1HeightInPx: /px$/.test(panel1.style.getPropertyValue('--accordion-panel-height')),
          panel2Open: panel2.hasAttribute('data-open'),
        }))
        .toEqual({
          panel1EndingStyle: true,
          panel1Hidden: false,
          panel1HeightInPx: true,
          panel2Open: true,
        });

      await expect.element(screen.getByTestId('panel-1')).toHaveAttribute('hidden');
      await expect.element(screen.getByTestId('panel-2')).not.toHaveAttribute('hidden');
    });
  });
});
