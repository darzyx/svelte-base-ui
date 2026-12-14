import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ViewportConformanceHost from './__fixtures__/ViewportConformanceHost.svelte';

export type ViewportConformanceKind = 'popover' | 'tooltip' | 'preview-card' | 'menu';

export interface ViewportConformanceConfig {
  kind: ViewportConformanceKind;
  openOn: 'click' | 'focus';
}

/**
 * Svelte 5 port of upstream `viewportConformanceTests.tsx` (unit / JSDOM portion).
 * Morphing containers & directional transitions run in `viewport-conformance.browser.test.ts`.
 */
export function describeViewportConformance(config: ViewportConformanceConfig): void {
  const { kind, openOn } = config;

  async function activateTrigger(
    user: ReturnType<typeof userEvent.setup>,
    trigger: HTMLElement,
  ): Promise<void> {
    if (openOn === 'click') {
      await user.click(trigger);
    } else {
      trigger.focus();
    }
  }

  describe(`Viewport conformance (${kind})`, () => {
    it('renders children inside the `[data-current]` container by default with no `[data-previous]`', () => {
      render(ViewportConformanceHost, {
        kind,
        rootProps: { open: true },
      });

      const content = screen.getByTestId('content');
      const currentContainer = content.closest('[data-current]');
      expect(currentContainer).not.toBe(null);
      expect(document.querySelector('[data-previous]')).toBe(null);

      const viewport = screen.getByTestId('viewport');
      expect(viewport).not.toHaveAttribute('data-transitioning');
      expect(viewport).not.toHaveAttribute('data-activation-direction');
    });

    it('updates content inside `[data-current]` when switching active triggers', async () => {
      const user = userEvent.setup();
      render(ViewportConformanceHost, { kind });

      await activateTrigger(user, screen.getByTestId('trigger1'));
      const firstContent = await screen.findByTestId('content');
      expect(firstContent).toHaveTextContent('Content: first');
      expect(firstContent.closest('[data-current]')).not.toBe(null);

      await activateTrigger(user, screen.getByTestId('trigger2'));
      await waitFor(() => {
        expect(screen.getByTestId('content')).toHaveTextContent('Content: second');
      });
      expect(screen.getByTestId('content').closest('[data-current]')).not.toBe(null);
    });
  });
}
