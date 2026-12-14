import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { flushSync } from 'svelte';
import TriggerFocusGuardsHost from './__fixtures__/TriggerFocusGuardsHost.svelte';

describe('createTriggerFocusGuards (browser)', () => {
  const cleanups: Array<() => void> = [];

  beforeEach(() => {
    (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = false;
  });

  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }
    (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  function injectStyle(css: string): void {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    cleanups.push(() => style.remove());
  }

  describe.each(['Popover', 'Menu'] as const)('%s', (component) => {
    type RenderedScreen = Awaited<ReturnType<typeof render>>;

    async function openPopup(screen: RenderedScreen) {
      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await userEvent.click(trigger);
      const expectedTarget = screen.getByTestId(component === 'Popover' ? 'inside' : 'popup');
      await expect.element(expectedTarget).toHaveFocus();
      return trigger.element() as HTMLElement;
    }

    describe.each(['forward', 'backward'] as const)('tabbing %s', (direction) => {
      function focusTabOrigin(screen: RenderedScreen, trigger: HTMLElement) {
        const el =
          direction === 'backward'
            ? trigger
            : (screen.getByTestId('inside').element() as HTMLElement);
        el.focus();
        flushSync();
      }

      it.each([
        ['ref', 0],
        ['function', 0],
        ['ref', -1],
        ['function', -1],
      ] as const)(
        'preserves the tab destination after the exit transition with finalFocus as a %s and trigger tabIndex=%s',
        async (finalFocusType, tabIndex) => {
          injectStyle(`
            .tfg-popup { transition: opacity 200ms; }
            .tfg-popup[data-ending-style] { opacity: 0; }
          `);

          const screen = await render(TriggerFocusGuardsHost, {
            scenario: 'exit-transition',
            component,
            direction,
            tabIndex,
            finalFocusType,
          });

          const trigger = await openPopup(screen);

          if (direction === 'backward' && component === 'Popover') {
            await userEvent.tab({ shift: true });
          } else {
            focusTabOrigin(screen, trigger);
          }

          await expect
            .element(direction === 'backward' ? trigger : screen.getByTestId('inside'))
            .toHaveFocus();
          expect(trigger).toHaveAttribute('aria-expanded', 'true');

          await userEvent.tab({ shift: direction === 'backward' });

          const destination = screen.getByTestId(direction === 'backward' ? 'before' : 'after');
          await expect.element(destination).toHaveFocus();
          await expect.element(screen.getByTestId('popup')).not.toBeInTheDocument();
          await expect.element(destination).toHaveFocus();
          expect(trigger).toHaveAttribute('tabindex', String(tabIndex));
        },
      );

      it.each(['disabled', 'tabIndex', 'hidden', 'removed', 'inserted', 'reordered'] as const)(
        'uses the current tab order when an adjacent control is %s during close',
        async (change) => {
          const screen = await render(TriggerFocusGuardsHost, {
            scenario: 'dynamic-adjacent',
            component,
            direction,
            tabIndex: -1,
            change,
          });

          focusTabOrigin(screen, await openPopup(screen));
          await userEvent.tab({ shift: direction === 'backward' });

          const target = screen.getByTestId('target');
          await expect.element(target).toHaveFocus();
          await expect.element(screen.getByTestId('popup')).not.toBeInTheDocument();
          await expect.element(target).toHaveFocus();
        },
      );

      it('preserves the surrounding modal dialog focus trap', async () => {
        const screen = await render(TriggerFocusGuardsHost, {
          scenario: 'modal-dialog-trap',
          component,
          direction,
          tabIndex: -1,
        });

        const destination = screen.getByRole('button', { name: 'Inside dialog' });
        await expect.element(destination).toHaveFocus();

        focusTabOrigin(screen, await openPopup(screen));
        await userEvent.tab({ shift: direction === 'backward' });

        await expect.element(screen.getByTestId('popup')).not.toBeInTheDocument();
        await expect.element(destination).toHaveFocus();
      });

      it.each([0, -1])(
        'returns focus to the trigger when no outside element is tabbable and trigger tabIndex=%s',
        async (tabIndex) => {
          const screen = await render(TriggerFocusGuardsHost, {
            scenario: 'no-outside-tabbable',
            component,
            direction,
            tabIndex,
          });

          const trigger = await openPopup(screen);
          focusTabOrigin(screen, trigger);

          await userEvent.tab({ shift: direction === 'backward' });

          await expect.element(trigger).toHaveFocus();
          await expect.element(screen.getByTestId('popup')).not.toBeInTheDocument();
          await expect.element(trigger).toHaveFocus();
          expect(trigger).toHaveAttribute('tabindex', String(tabIndex));
        },
      );
    });
  });
});
