import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import FloatingPortalHost from './__fixtures__/FloatingPortalHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('FloatingPortal', () => {
  afterEach(() => {
    cleanup();
  });

  test('allows custom containers', async () => {
    const customRoot = document.createElement('div');
    customRoot.id = 'custom-root';
    document.body.appendChild(customRoot);

    try {
      render(FloatingPortalHost, { props: { mode: 'basic', container: customRoot } });
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      const parent = screen.getByTestId('floating').parentElement;
      expect(parent?.hasAttribute('data-base-ui-portal')).toBe(true);
      expect(parent?.parentElement).toBe(customRoot);
    } finally {
      customRoot.remove();
    }
  });

  test('allows getter functions as containers', async () => {
    const el = document.createElement('div');
    document.body.appendChild(el);

    try {
      render(FloatingPortalHost, { props: { mode: 'basic', container: () => el } });
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      const parent = screen.getByTestId('floating').parentElement;
      expect(parent?.hasAttribute('data-base-ui-portal')).toBe(true);
      expect(parent?.parentElement).toBe(el);
    } finally {
      document.body.removeChild(el);
    }
  });

  test('allows containers to be initially null', async () => {
    render(FloatingPortalHost, { props: { mode: 'initially-null' } });

    await fireEvent.click(screen.getByTestId('reference'));
    await flushMicrotasks();

    const subRoot = screen.getByTestId('floating').parentElement;
    const root = screen.getByTestId('root');
    expect(root).toBe(subRoot?.parentElement);
  });

  test('reattaches the portal when the container changes', async () => {
    const customRoot = document.createElement('div');
    document.body.appendChild(customRoot);

    try {
      render(FloatingPortalHost, { props: { mode: 'switcher', customRoot } });

      await fireEvent.click(screen.getByTestId('reference'));
      expect((await screen.findByTestId('floating')).parentElement?.parentElement).toBe(
        document.body,
      );

      await fireEvent.click(screen.getByTestId('use-element'));
      expect((await screen.findByTestId('floating')).parentElement?.parentElement).toBe(customRoot);

      await fireEvent.click(screen.getByTestId('use-undefined'));
      const floatingInBodyAgain = await screen.findByTestId('floating');
      expect(floatingInBodyAgain.parentElement?.parentElement).toBe(document.body);
      expect(customRoot.contains(floatingInBodyAgain)).toBe(false);
    } finally {
      customRoot.remove();
    }
  });

  test('forwards HTML props to the portal element', async () => {
    render(FloatingPortalHost, { props: { mode: 'html-props' } });
    await flushMicrotasks();

    const portal = document.querySelector('[data-testid="portal-element"]') as HTMLElement | null;
    expect(portal).not.toBeNull();
    expect(portal).toHaveClass('closed');
    expect(portal).toHaveAttribute('data-base-ui-portal');
  });

  test('uses the rendered portal ID for the aria-owns relationship', async () => {
    render(FloatingPortalHost, { props: { mode: 'aria-owns' } });
    await flushMicrotasks();

    expect(document.querySelector('[aria-owns]')).toHaveAttribute('aria-owns', 'custom-portal');
  });

  test('Portal (FloatingPortalLite) forwards HTML props to the portal element', async () => {
    render(FloatingPortalHost, { props: { mode: 'lite' } });
    await flushMicrotasks();

    const portal = document.querySelector('[data-testid="lite-portal"]');
    expect(portal).not.toBeNull();
  });
});
