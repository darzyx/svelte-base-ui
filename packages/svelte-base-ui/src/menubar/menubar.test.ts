import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Menubar } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import MenuRegressionHost from '../menu/__fixtures__/MenuRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Menubar />', () => {
  describeConformance(Menubar, () => ({
    refInstanceof: HTMLDivElement,
  }));

  it('manages roving tabindex across top-level triggers with Arrow/Home/End keys', async () => {
    render(MenuRegressionHost, { mode: 'menubar-roving' });

    const file = screen.getByTestId('mb-file');
    const edit = screen.getByTestId('mb-edit');
    const view = screen.getByTestId('mb-view');

    expect(file.getAttribute('tabindex')).toBe('0');
    expect(edit.getAttribute('tabindex')).toBe('-1');
    expect(view.getAttribute('tabindex')).toBe('-1');

    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(edit);
    expect(edit.getAttribute('tabindex')).toBe('0');
    expect(file.getAttribute('tabindex')).toBe('-1');

    await fireEvent.keyDown(edit, { key: 'End' });
    expect(document.activeElement).toBe(view);
    expect(view.getAttribute('tabindex')).toBe('0');

    await fireEvent.keyDown(view, { key: 'Home' });
    expect(document.activeElement).toBe(file);
    expect(file.getAttribute('tabindex')).toBe('0');
  });

  it('skips disabled menus during arrow navigation and always preserves a tabindex=0 stop', async () => {
    render(MenuRegressionHost, { mode: 'menubar-disabled-middle' });

    const file = screen.getByTestId('mb-file');
    const edit = screen.getByTestId('mb-edit');
    const view = screen.getByTestId('mb-view');

    expect(file.getAttribute('tabindex')).toBe('0');
    expect(edit.getAttribute('tabindex')).toBe('-1');
    expect(view.getAttribute('tabindex')).toBe('-1');

    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(view);
    expect(view.getAttribute('tabindex')).toBe('0');
    expect(file.getAttribute('tabindex')).toBe('-1');

    await fireEvent.keyDown(view, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(file);
    expect(file.getAttribute('tabindex')).toBe('0');
  });

  it('uses ArrowDown/ArrowUp to move between triggers in vertical Menubar and omits trigger focus guards', async () => {
    render(MenuRegressionHost, { mode: 'menubar-vertical' });

    const file = screen.getByTestId('mb-file');
    const view = screen.getByTestId('mb-view');

    file.focus();
    await fireEvent.keyDown(file, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(view);
    expect(screen.queryByTestId('mb-file-popup')).toBeNull();

    // Opening a menu inside Menubar does not render trigger FocusGuard spans (which omit data-type)
    await fireEvent.click(view);
    expect(screen.getByTestId('mb-view-popup')).toBeTruthy();
    expect(view.previousElementSibling?.hasAttribute('data-base-ui-focus-guard')).toBeFalsy();
    expect(document.querySelectorAll('[data-base-ui-focus-guard]:not([data-type])').length).toBe(0);
  });
});
