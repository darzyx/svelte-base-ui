import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { renderAndHydrate } from '../../test/hydrate.js';
import NavMenuPartsHost from '../__fixtures__/NavMenuPartsHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

describe('<NavigationMenu.Content />', () => {
  describe('server-side rendering', () => {
    it(
      'keeps the content mounted (hidden) in the DOM when keepMounted is true',
      async () => {
        const result = await renderAndHydrate({
          component: NavMenuPartsHost,
          props: { scenario: 'content-keep-mounted', keepMounted: true },
        });
        try {
          const ssrDiv = document.createElement('div');
          ssrDiv.innerHTML = result.ssrHtml;
          const contents = ssrDiv.querySelectorAll('[data-testid="content-1"]');
          expect(contents.length).toBe(1);
        } finally {
          result.cleanup();
        }
      },
      30000,
    );

    it(
      'does not keep the content mounted in the DOM when keepMounted is false',
      async () => {
        const result = await renderAndHydrate({
          component: NavMenuPartsHost,
          props: { scenario: 'content-keep-mounted', keepMounted: false },
        });
        try {
          const ssrDiv = document.createElement('div');
          ssrDiv.innerHTML = result.ssrHtml;
          const contents = ssrDiv.querySelectorAll('[data-testid="content-1"]');
          expect(contents.length).toBe(0);
        } finally {
          result.cleanup();
        }
      },
      30000,
    );
  });

  it('keeps the content mounted (hidden) post-hydration when keepMounted is true', () => {
    render(NavMenuPartsHost, { scenario: 'content-keep-mounted', keepMounted: true });

    const contents = screen.queryAllByTestId('content-1');
    expect(contents.length).toBe(1);
    expect(contents[0]).toHaveAttribute('hidden');
  });

  it('does not keep the content mounted post-hydration when keepMounted is false', () => {
    render(NavMenuPartsHost, { scenario: 'content-keep-mounted', keepMounted: false });

    const contents = screen.queryAllByTestId('content-1');
    expect(contents.length).toBe(0);
  });

  it('moves content into the popup and keeps it there when switching triggers', async () => {
    render(NavMenuPartsHost, { scenario: 'content-switch-keep-mounted' });

    const list = screen.getByTestId('list');

    await fireEvent.click(screen.getByRole('button', { name: 'Item 1' }));
    await flushMicrotasks();

    const viewport = screen.getByTestId('viewport');
    const content1 = screen.getByTestId('content-1');
    expect(viewport.contains(content1)).toBe(true);
    expect(list.contains(content1)).toBe(false);

    await fireEvent.click(screen.getByRole('button', { name: 'Item 2' }));
    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.queryByTestId('content-2')).not.toBe(null);
    });

    const content1After = screen.queryByTestId('content-1');
    const content2 = screen.queryByTestId('content-2');
    if (!content1After || !content2) {
      throw new Error('Expected both contents to remain mounted inside the viewport.');
    }
    expect(viewport.contains(content1After)).toBe(true);
    expect(viewport.contains(content2)).toBe(true);
  });

  it('keeps content mounted inside the popup when closed if the portal is kept mounted', async () => {
    const user = userEvent.setup();
    render(NavMenuPartsHost, {
      scenario: 'content-keep-mounted',
      keepMounted: true,
      keepMountedPortal: true,
    });

    await user.click(screen.getByRole('button', { name: 'Item 1' }));
    await flushMicrotasks();

    const viewport = screen.getByTestId('viewport');
    expect(viewport.contains(screen.getByTestId('content-1'))).toBe(true);

    await user.keyboard('{Escape}');
    await flushMicrotasks();

    await waitFor(() => {
      expect(screen.getByTestId('content-1')).toHaveAttribute('hidden');
    });

    expect(viewport.contains(screen.getByTestId('content-1'))).toBe(true);
  });
});
