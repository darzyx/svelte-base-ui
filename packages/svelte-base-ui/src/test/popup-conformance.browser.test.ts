import { render } from 'vitest-browser-svelte';
import { describe, expect, it, vi } from 'vitest';
import PopupAnimationConformanceHost from './__fixtures__/PopupAnimationConformanceHost.svelte';

type PopupAnimationKind =
  | 'popover'
  | 'tooltip'
  | 'preview-card'
  | 'menu'
  | 'select'
  | 'combobox'
  | 'dialog'
  | 'alert-dialog';

let animSeq = 0;

function makeAnimCss() {
  animSeq += 1;
  const animName = `popup-conf-anim-${animSeq}`;
  const className = `popup-conf-cls-${animSeq}`;
  const customStyle = `
    @keyframes ${animName}-enter {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes ${animName}-exit {
      from { opacity: 1; }
      to { opacity: 0; }
    }
    .${className}[data-open] {
      animation: ${animName}-enter 180ms linear;
    }
    .${className}[data-ending-style] {
      animation: ${animName}-exit 180ms linear;
    }
  `;
  return { className, customStyle };
}

function getPopup(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-testid="popup"]');
}

function isPopupHidden(el: HTMLElement | null): boolean {
  if (!el) return true;
  if (el.hidden || el.closest('[hidden]') !== null) return true;
  const style = getComputedStyle(el);
  return style.display === 'none' || style.visibility === 'hidden';
}

function isAnimating(): boolean {
  const el = getPopup();
  if (!el) return false;
  return el.getAnimations().some((a) => a.playState === 'running');
}

function describePopupAnimationBrowser(kind: PopupAnimationKind) {
  describe(`Popup animation & onOpenChangeComplete browser conformance (${kind})`, () => {
    it('does not call onOpenChangeComplete on mount when closed', async () => {
      const onOpenChangeComplete = vi.fn();
      await render(PopupAnimationConformanceHost, {
        kind,
        open: false,
        onOpenChangeComplete,
      });
      await Promise.resolve();
      expect(onOpenChangeComplete).not.toHaveBeenCalled();
    });

    it('calls onOpenChangeComplete(true) on open when there is no enter animation', async () => {
      const onOpenChangeComplete = vi.fn();
      const screen = await render(PopupAnimationConformanceHost, {
        kind,
        open: false,
        onOpenChangeComplete,
      });

      await screen.rerender({ kind, open: true, onOpenChangeComplete });
      await expect.poll(() => onOpenChangeComplete.mock.calls.length).toBeGreaterThan(0);
      expect(onOpenChangeComplete.mock.calls).toEqual([[true]]);
    });

    it('calls onOpenChangeComplete(false) on close when there is no exit animation', async () => {
      const onOpenChangeComplete = vi.fn();
      const screen = await render(PopupAnimationConformanceHost, {
        kind,
        open: true,
        onOpenChangeComplete,
      });

      await expect.poll(() => onOpenChangeComplete.mock.calls.length).toBeGreaterThan(0);
      onOpenChangeComplete.mockClear();

      await screen.rerender({ kind, open: false, onOpenChangeComplete });
      if (kind === 'select') {
        await expect.poll(() => isPopupHidden(getPopup())).toBe(true);
      } else {
        await expect.poll(() => getPopup()).toBeNull();
      }
      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[false]]);
    });

    it('calls onOpenChangeComplete(true) only after the enter animation finishes', async () => {
      const { className, customStyle } = makeAnimCss();
      const onOpenChangeComplete = vi.fn();
      const screen = await render(PopupAnimationConformanceHost, {
        kind,
        open: false,
        onOpenChangeComplete,
        popupClass: className,
        customStyle,
      });

      await screen.rerender({
        kind,
        open: true,
        onOpenChangeComplete,
        popupClass: className,
        customStyle,
      });

      await expect.poll(() => isAnimating()).toBe(true);
      expect(onOpenChangeComplete).not.toHaveBeenCalled();

      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true]]);
    });

    it('calls onOpenChangeComplete(false) only after the exit animation finishes', async () => {
      const { className, customStyle } = makeAnimCss();
      const onOpenChangeComplete = vi.fn();
      const screen = await render(PopupAnimationConformanceHost, {
        kind,
        open: true,
        onOpenChangeComplete,
        popupClass: className,
        customStyle,
      });

      await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true]]);
      onOpenChangeComplete.mockClear();

      await screen.rerender({
        kind,
        open: false,
        onOpenChangeComplete,
        popupClass: className,
        customStyle,
      });

      await expect.poll(() => getPopup()?.hasAttribute('data-ending-style')).toBe(true);
      await expect.poll(() => isAnimating()).toBe(true);
      expect(onOpenChangeComplete).not.toHaveBeenCalled();

      if (kind === 'select') {
        await expect.poll(() => isPopupHidden(getPopup())).toBe(true);
      } else {
        await expect.poll(() => getPopup()).toBeNull();
      }
      expect(onOpenChangeComplete.mock.calls).toEqual([[false]]);
    });

    it('removes the popup when there is no exit animation defined', async () => {
      const screen = await render(PopupAnimationConformanceHost, { kind, open: true });
      await expect.poll(() => getPopup()).not.toBeNull();

      await screen.rerender({ kind, open: false });
      if (kind === 'select') {
        await expect.poll(() => isPopupHidden(getPopup())).toBe(true);
      } else {
        await expect.poll(() => getPopup()).toBeNull();
      }
    });

    it('hides the kept-mounted popup only after the exit animation finishes', async () => {
      const { className, customStyle } = makeAnimCss();
      const screen = await render(PopupAnimationConformanceHost, {
        kind,
        open: true,
        keepMounted: true,
        popupClass: className,
        customStyle,
      });

      await expect.poll(() => getPopup()).not.toBeNull();

      await screen.rerender({
        kind,
        open: false,
        keepMounted: true,
        popupClass: className,
        customStyle,
      });

      await expect.poll(() => getPopup()?.hasAttribute('data-ending-style')).toBe(true);
      expect(getPopup()!.getAnimations().length).toBeGreaterThan(0);
      expect(isPopupHidden(getPopup())).toBe(false);

      await expect.poll(() => isPopupHidden(getPopup())).toBe(true);
    });
  });
}

describePopupAnimationBrowser('popover');
describePopupAnimationBrowser('tooltip');
describePopupAnimationBrowser('preview-card');
describePopupAnimationBrowser('menu');
describePopupAnimationBrowser('select');
describePopupAnimationBrowser('combobox');
describePopupAnimationBrowser('dialog');
describePopupAnimationBrowser('alert-dialog');
