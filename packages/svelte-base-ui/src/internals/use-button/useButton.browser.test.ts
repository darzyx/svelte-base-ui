import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import UseButtonHost from '../__fixtures__/UseButtonHost.svelte';

describe('useButton (browser)', () => {
  afterEach(() => {
    cleanup();
  });

  it('can be activated with Enter when the keyboard event originates inside a shadow root', () => {
    const clickSpy = vi.fn();

    render(UseButtonHost, {
      props: {
        tag: 'span',
        native: false,
        shadowInner: true,
        extraProps: { onclick: clickSpy },
      },
    });

    const host = screen.getByRole('button');
    const inner = host.shadowRoot?.querySelector('span');

    expect(inner).toBeTruthy();

    inner!.focus();
    inner!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        composed: true,
      }),
    );

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
