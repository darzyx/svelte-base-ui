import { render } from 'vitest-browser-svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PopupConformanceHost from './__fixtures__/PopupConformanceHost.svelte';
import type { PopupConformanceKind } from './popupConformanceTests.js';

export interface PopupBrowserConformanceConfig {
  kind: PopupConformanceKind;
  alwaysMounted?: 'only-after-open';
  exitAnimation?: boolean;
}

/**
 * Svelte 5 real-browser port of upstream `popupConformanceTests` (`onOpenChangeComplete`
 * and CSS enter/exit animation lifecycle tests).
 */
export function describePopupBrowserConformance(config: PopupBrowserConformanceConfig): void {
  const { kind, alwaysMounted, exitAnimation = true } = config;

  const baseProps = (overrides: Record<string, any> = {}) => ({
    kind,
    controlled: overrides.controlled ?? true,
    root: overrides.root ?? {},
    trigger: { 'data-testid': 'trigger', ...(overrides.trigger ?? {}) },
    popup: { 'data-testid': 'popup', ...(overrides.popup ?? {}) },
    portal: overrides.portal ?? {},
    positioner: overrides.positioner ?? {},
    customStyle: overrides.customStyle ?? '',
  });

  describe(`Popup browser conformance (${kind})`, () => {
    afterEach(() => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    });

    it('onOpenChangeComplete is not called on mount when closed', async () => {
      const onOpenChangeComplete = vi.fn();
      await render(
        PopupConformanceHost,
        baseProps({ root: { open: false, onOpenChangeComplete } }),
      );
      await Promise.resolve();
      expect(onOpenChangeComplete).not.toHaveBeenCalled();
    });

    it('onOpenChangeComplete is called on open and close without animations', async () => {
      const onOpenChangeComplete = vi.fn();
      const { rerender } = await render(
        PopupConformanceHost,
        baseProps({ root: { open: false, onOpenChangeComplete } }),
      );

      await rerender(baseProps({ root: { open: true, onOpenChangeComplete } }));
      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true]]);

      await rerender(baseProps({ root: { open: false, onOpenChangeComplete } }));
      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true], [false]]);
    });

    if (exitAnimation) {
      it('onOpenChangeComplete waits for enter and exit CSS animations to finish', async () => {
        const animId = `${kind}-${Math.random().toString(36).slice(2, 8)}`;
        const cls = `anim-popup-${animId}`;
        const customStyle = `
          @keyframes ${animId}-enter { from { opacity: 0; } to { opacity: 1; } }
          @keyframes ${animId}-exit { from { opacity: 1; } to { opacity: 0; } }
          .${cls}[data-open] { animation: ${animId}-enter 180ms linear; }
          .${cls}[data-ending-style] { animation: ${animId}-exit 180ms linear; }
        `;

        const onOpenChangeComplete = vi.fn();
        const screen = await render(
          PopupConformanceHost,
          baseProps({
            root: { open: false, onOpenChangeComplete },
            popup: { class: cls },
            customStyle,
          }),
        );

        await screen.rerender(
          baseProps({
            root: { open: true, onOpenChangeComplete },
            popup: { class: cls },
            customStyle,
          }),
        );

        const popup = screen.getByTestId('popup');
        await expect
          .poll(() => popup.element().getAnimations().some((a) => a.playState === 'running'))
          .toBe(true);
        expect(onOpenChangeComplete).not.toHaveBeenCalled();

        await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true]]);
        onOpenChangeComplete.mockClear();

        await screen.rerender(
          baseProps({
            root: { open: false, onOpenChangeComplete },
            popup: { class: cls },
            customStyle,
          }),
        );

        await expect.element(popup).toHaveAttribute('data-ending-style');
        await expect
          .poll(() => popup.element().getAnimations().some((a) => a.playState === 'running'))
          .toBe(true);
        expect(onOpenChangeComplete).not.toHaveBeenCalled();

        await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[false]]);
        if (!alwaysMounted) {
          await expect.element(popup).not.toBeInTheDocument();
        }
      });

      it('keeps keepMounted popup visible during exit animation and hides it after', async () => {
        const animId = `km-${kind}-${Math.random().toString(36).slice(2, 8)}`;
        const cls = `anim-km-${animId}`;
        const customStyle = `
          @keyframes ${animId}-exit { from { opacity: 1; } to { opacity: 0; } }
          .${cls}[data-open] { opacity: 1; }
          .${cls}[data-ending-style] { animation: ${animId}-exit 150ms linear; }
        `;

        const screen = await render(
          PopupConformanceHost,
          baseProps({
            root: { open: true },
            portal: alwaysMounted ? {} : { keepMounted: true },
            popup: { class: cls },
            customStyle,
          }),
        );

        const popup = screen.getByTestId('popup');
        await expect.element(popup).toBeVisible();

        await screen.rerender(
          baseProps({
            root: { open: false },
            portal: alwaysMounted ? {} : { keepMounted: true },
            popup: { class: cls },
            customStyle,
          }),
        );

        await expect.element(popup).toHaveAttribute('data-ending-style');
        await expect
          .poll(() => popup.element().getAnimations().length > 0)
          .toBe(true);

        await expect
          .poll(() => {
            const el = document.querySelector('[data-testid="popup"]') as HTMLElement | null;
            if (!el) return true;
            const hiddenAncestor = el.closest('[hidden]');
            return hiddenAncestor !== null || el.hasAttribute('data-closed');
          })
          .toBe(true);
      });
    }
  });
}
