import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { NavigationMenu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import MenuRegressionHost from '../menu/__fixtures__/MenuRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<NavigationMenu />', () => {
  describeConformance(NavigationMenu.Root, () => ({
    refInstanceof: HTMLElement,
  }));

  it('wires aria-owns on visually-hidden owner span and restores focus to trigger on Escape', async () => {
    const { container } = render(MenuRegressionHost, { mode: 'nav-menu' });

    const trigger = screen.getByTestId('nav-trigger-docs');
    await fireEvent.click(trigger);

    const popup = screen.getByTestId('nav-popup');
    const viewport = screen.getByTestId('nav-viewport');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-owns')).toBeNull();
    const ownerSpan = container.querySelector(`span[aria-owns="${viewport.id}"]`);
    expect(ownerSpan).not.toBeNull();

    await fireEvent.keyDown(popup, { key: 'Escape' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('dismisses open NavigationMenu when focus moves outside', async () => {
    render(MenuRegressionHost, { mode: 'nav-menu' });

    const trigger = screen.getByTestId('nav-trigger-docs');
    await fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const outside = screen.getByTestId('nav-outside');
    await fireEvent.focusOut(trigger, { relatedTarget: outside });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
