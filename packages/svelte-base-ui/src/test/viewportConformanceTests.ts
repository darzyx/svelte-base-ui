import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Side } from '../internals/useAnchorPositioning.js';
import ViewportConformanceHost from './__fixtures__/ViewportConformanceHost.svelte';

export type ViewportConformanceKind = 'popover' | 'tooltip' | 'preview-card' | 'menu';

export interface ViewportConformanceConfig {
  kind: ViewportConformanceKind;
  openOn: 'click' | 'focus';
}

interface AnchoringCase {
  side: Side;
  direction: 'ltr' | 'rtl';
  expected: {
    position?: string;
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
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
    it('renders children in the `current` container by default', () => {
      render(ViewportConformanceHost, {
        kind,
        rootProps: { open: true },
        triggers: [{ id: 'trigger-1', testId: 'trigger1', label: 'Trigger' }],
      });

      const content = screen.getByTestId('content');
      const currentContainer = content.closest('[data-current]');
      expect(currentContainer).not.toBe(null);
      expect(currentContainer!.textContent?.trim()).toBe('Content');
      expect(document.querySelector('[data-previous]')).toBe(null);

      const viewport = screen.getByTestId('viewport');
      expect(viewport).not.toHaveAttribute('data-transitioning');
      expect(viewport).not.toHaveAttribute('data-activation-direction');
    });

    it('remounts the `current` container when the active trigger changes', async () => {
      const user = userEvent.setup();
      render(ViewportConformanceHost, { kind });

      await activateTrigger(user, screen.getByTestId('trigger1'));
      const firstContent = await screen.findByTestId('content');
      expect(firstContent).toHaveTextContent('Content: first');
      const firstContainer = firstContent.closest('[data-current]');
      expect(firstContainer).not.toBe(null);

      await activateTrigger(user, screen.getByTestId('trigger2'));
      await waitFor(() => {
        expect(screen.getByTestId('content')).toHaveTextContent('Content: second');
      });
      const secondContainer = screen.getByTestId('content').closest('[data-current]');
      expect(secondContainer).not.toBe(null);
      expect(secondContainer).not.toBe(firstContainer);
    });

    it('does not restart a transition when the active trigger remounts while closed and retained', async () => {
      const user = userEvent.setup();
      const rootProps = {
        defaultOpen: true,
        defaultTriggerId: 'trigger',
        onOpenChange(open: boolean, eventDetails: { preventUnmountOnClose(): void }) {
          if (!open) {
            eventDetails.preventUnmountOnClose();
          }
        },
      };

      const { rerender } = render(ViewportConformanceHost, {
        kind,
        rootProps,
        triggers: [
          { key: 'a', id: 'trigger', testId: 'trigger', payload: 'one', label: 'Trigger' },
        ],
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.getByTestId('popup')).toHaveAttribute('data-closed');
      });

      await rerender({
        kind,
        rootProps,
        triggers: [
          { key: 'b', id: 'trigger', testId: 'trigger', payload: 'one', label: 'Trigger' },
        ],
      });

      expect(screen.getByTestId('popup')).toHaveAttribute('data-closed');
      expect(screen.getByTestId('viewport')).not.toHaveAttribute('data-transitioning');
      expect(document.querySelector('[data-previous]')).toBe(null);
    });

    it.each<AnchoringCase>([
      {
        side: 'top',
        direction: 'ltr',
        expected: { position: 'absolute', bottom: '0px', left: '0px' },
      },
      {
        side: 'top',
        direction: 'rtl',
        expected: { position: 'absolute', bottom: '0px', left: '0px' },
      },
      { side: 'bottom', direction: 'ltr', expected: {} },
      { side: 'bottom', direction: 'rtl', expected: {} },
      {
        side: 'left',
        direction: 'ltr',
        expected: { position: 'absolute', top: '0px', right: '0px' },
      },
      {
        side: 'left',
        direction: 'rtl',
        expected: { position: 'absolute', top: '0px', right: '0px' },
      },
      { side: 'right', direction: 'ltr', expected: {} },
      { side: 'right', direction: 'rtl', expected: {} },
      {
        side: 'inline-start',
        direction: 'ltr',
        expected: { position: 'absolute', top: '0px', right: '0px' },
      },
      { side: 'inline-start', direction: 'rtl', expected: {} },
      { side: 'inline-end', direction: 'ltr', expected: {} },
      {
        side: 'inline-end',
        direction: 'rtl',
        expected: { position: 'absolute', top: '0px', right: '0px' },
      },
    ])('anchors the popup for side=$side in $direction mode', ({ side, direction, expected }) => {
      render(ViewportConformanceHost, {
        kind,
        direction,
        rootProps: { open: true },
        positionerProps: { side, collisionAvoidance: { side: 'none' } },
      });

      const { style } = screen.getByTestId('popup');
      expect(style.position).toBe(expected.position ?? '');
      expect(style.top).toBe(expected.top ?? '');
      expect(style.right).toBe(expected.right ?? '');
      expect(style.bottom).toBe(expected.bottom ?? '');
      expect(style.left).toBe(expected.left ?? '');
    });
  });
}
