import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import DrawerPopupHost from './__fixtures__/DrawerPopupHost.svelte';

describe('<Drawer.Popup /> (browser)', () => {
  it('includes border size in frontmost height CSS variable for nested drawers', async () => {
    render(DrawerPopupHost, { mode: 'nested-border-height' });

    const parentPopup = document.querySelector<HTMLElement>('[data-testid="parent-popup"]')!;
    const childPopup = document.querySelector<HTMLElement>('[data-testid="child-popup"]')!;

    await expect
      .poll(() => parentPopup.style.getPropertyValue('--drawer-frontmost-height'))
      .toBe(`${childPopup.offsetHeight}px`);
    expect(childPopup.offsetHeight).toBeGreaterThan(childPopup.scrollHeight);
  });

  it('clears parent nested drawer state when a nested drawer starts closing before unmount', async () => {
    const prev = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

    const styleText = `
      @keyframes test-drawer-exit {
        to {
          opacity: 0;
        }
      }

      .animation-test-child-popup[data-ending-style] {
        animation: test-drawer-exit 100ms;
      }
    `;

    try {
      render(DrawerPopupHost, { mode: 'exit-clears-nested', styleText });

      const parentPopup = document.querySelector<HTMLElement>('[data-testid="parent-popup"]')!;

      await expect
        .poll(() => parentPopup.style.getPropertyValue('--nested-drawers'))
        .toBe('1');
      expect(parentPopup.getAttribute('data-nested-drawer-open')).toBe('');

      const closeBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Close nested drawer',
      )!;
      closeBtn.click();

      await expect
        .poll(() =>
          document
            .querySelector<HTMLElement>('[data-testid="child-popup"]')
            ?.hasAttribute('data-ending-style'),
        )
        .toBe(true);
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
      expect(parentPopup.hasAttribute('data-nested-drawer-open')).toBe(false);

      await expect
        .poll(() => document.querySelector('[data-testid="child-popup"]'))
        .toBeNull();
    } finally {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = prev;
    }
  });

  it('keeps a fixed height applied while a nested drawer closes', async () => {
    const prev = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

    const styleText = `
      @keyframes test-drawer-exit {
        to {
          opacity: 0;
        }
      }

      .animation-test-parent-popup {
        height: var(--drawer-height, auto);
        overflow: hidden;
        transition: height 100ms linear;
      }

      .animation-test-parent-popup[data-nested-drawer-open] {
        height: var(--drawer-frontmost-height, var(--drawer-height));
      }

      .animation-test-parent-content {
        display: block;
        height: 160px;
      }

      .animation-test-child-content {
        display: block;
        height: 64px;
      }

      .animation-test-child-popup[data-ending-style] {
        animation: test-drawer-exit 100ms;
      }
    `;

    try {
      render(DrawerPopupHost, { mode: 'fixed-height-close', styleText });

      const parentPopup = document.querySelector<HTMLElement>('[data-testid="parent-popup"]')!;
      const openBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Open nested drawer',
      )!;
      openBtn.click();

      await expect
        .poll(() => parentPopup.getAttribute('data-nested-drawer-open'))
        .toBe('');
      await expect
        .poll(() => parentPopup.style.getPropertyValue('--drawer-height'))
        .not.toBe('');

      const mutations: Array<{ hasNested: boolean; drawerHeight: string }> = [];
      const observer = new MutationObserver(() => {
        mutations.push({
          hasNested: parentPopup.hasAttribute('data-nested-drawer-open'),
          drawerHeight: parentPopup.style.getPropertyValue('--drawer-height'),
        });
      });

      observer.observe(parentPopup, {
        attributeFilter: ['data-nested-drawer-open', 'style'],
        attributes: true,
      });

      const closeBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Close nested drawer',
      )!;
      closeBtn.click();

      await expect
        .poll(() =>
          document
            .querySelector<HTMLElement>('[data-testid="child-popup"]')
            ?.hasAttribute('data-ending-style'),
        )
        .toBe(true);
      await expect
        .poll(() => parentPopup.hasAttribute('data-nested-drawer-open'))
        .toBe(false);
      await expect
        .poll(() => parentPopup.style.getPropertyValue('--drawer-height'))
        .not.toBe('');
      await expect
        .poll(() => mutations.some((mutation) => !mutation.hasNested && mutation.drawerHeight !== ''))
        .toBe(true);

      observer.disconnect();

      await expect
        .poll(() => document.querySelector('[data-testid="child-popup"]'))
        .toBeNull();
    } finally {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = prev;
    }
  });

  it('restores a fixed height before nested state when reopening a nested drawer', async () => {
    const prev = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

    const styleText = `
      .animation-test-parent-popup {
        height: var(--drawer-height, auto);
        overflow: hidden;
        transition: height 100ms linear;
      }

      .animation-test-parent-popup[data-nested-drawer-open] {
        height: var(--drawer-frontmost-height, var(--drawer-height));
      }

      .animation-test-parent-content {
        display: block;
        height: 160px;
      }

      .animation-test-child-content {
        display: block;
        height: 64px;
      }
    `;

    try {
      render(DrawerPopupHost, { mode: 'fixed-height-reopen', styleText });

      const parentPopup = document.querySelector<HTMLElement>('[data-testid="parent-popup"]')!;
      const findButton = (label: string) =>
        Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent?.trim() === label,
        )!;

      findButton('Open nested drawer').click();

      await expect
        .poll(() => parentPopup.getAttribute('data-nested-drawer-open'))
        .toBe('');

      findButton('Close nested drawer').click();

      await expect
        .poll(() => parentPopup.hasAttribute('data-nested-drawer-open'))
        .toBe(false);
      await expect
        .poll(() => document.querySelector('[data-testid="child-popup"]'))
        .toBeNull();

      const mutations: Array<{ hasNested: boolean; drawerHeight: string }> = [];
      const observer = new MutationObserver(() => {
        mutations.push({
          hasNested: parentPopup.hasAttribute('data-nested-drawer-open'),
          drawerHeight: parentPopup.style.getPropertyValue('--drawer-height'),
        });
      });

      observer.observe(parentPopup, {
        attributeFilter: ['data-nested-drawer-open', 'style'],
        attributes: true,
      });

      findButton('Open nested drawer').click();

      await expect
        .poll(() => parentPopup.getAttribute('data-nested-drawer-open'))
        .toBe('');
      await expect
        .poll(() => mutations.find((mutation) => mutation.hasNested)?.drawerHeight ?? '')
        .not.toBe('');

      observer.disconnect();
    } finally {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = prev;
    }
  });
});
