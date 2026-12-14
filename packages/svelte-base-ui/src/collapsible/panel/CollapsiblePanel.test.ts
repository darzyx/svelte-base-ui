import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { Collapsible, type CollapsiblePanelState } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import CollapsiblePanelUpstreamHost from './__fixtures__/CollapsiblePanelUpstreamHost.svelte';

const PANEL_CONTENT = 'This is panel content';

function waitForAnimationFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-collapsible-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      define: { 'typeof window': '"undefined"' },
      server: { middlewareMode: true, ws: false, hmr: false },
      optimizeDeps: { noDiscovery: true },
      ssr: { external: true, optimizeDeps: { noDiscovery: true } },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

async function renderToHtml(props: Record<string, any>) {
  const filename = getSvelteComponentFilename(CollapsiblePanelUpstreamHost)!;
  const server = await getSsrServer();
  let rendered: { body: string };
  vi.stubGlobal('window', undefined);
  try {
    // Match real Node SSR where `window` is undefined so Render.svelte serializes inline styles into HTML.
    const [{ render: ssrRender }, ssrMod] = await Promise.all([
      server.ssrLoadModule('svelte/server'),
      server.ssrLoadModule(filename),
    ]);
    rendered = ssrRender(ssrMod.default, { props });
  } finally {
    vi.unstubAllGlobals();
  }
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);
  return {
    container,
    cleanup() {
      container.remove();
    },
  };
}

describe('<Collapsible.Panel />', () => {
  describeConformance(Collapsible.Panel, () => ({
    wrapper: Collapsible.Root,
    wrapperProps: { defaultOpen: true },
    refInstanceof: window.HTMLDivElement,
  }));

  it('warns when hiddenUntilFound overrides keepMounted={false}', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(CollapsiblePanelUpstreamHost, { scenario: 'warn-hidden-until-found' });

      expect(warnSpy).toHaveBeenCalledWith(
        'Base UI: The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.',
      );
      expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
    } finally {
      warnSpy.mockRestore();
    }
  });

  describe('prop: keepMounted', () => {
    it('does not unmount the panel when true', async () => {
      render(CollapsiblePanelUpstreamHost, { scenario: 'keep-mounted' });

      const trigger = screen.getByRole('button');

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
      expect(screen.queryByText(PANEL_CONTENT)).not.toBeVisible();
      expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-closed');

      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger.getAttribute('aria-controls')).toBe(
        screen.queryByText(PANEL_CONTENT)?.getAttribute('id'),
      );
      expect(screen.queryByText(PANEL_CONTENT)).toBeVisible();
      expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-open');
      expect(trigger).toHaveAttribute('data-panel-open');

      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger.getAttribute('aria-controls')).toBe(null);
      expect(screen.queryByText(PANEL_CONTENT)).not.toBeVisible();
      expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-closed');
    });
  });

  it('unmounts a panel that mounts after the close has already entered the ending phase', async () => {
    const renderedStatuses: Array<CollapsiblePanelState['transitionStatus']> = [];

    render(CollapsiblePanelUpstreamHost, {
      scenario: 'mounts-during-ending',
      onRenderStatus: (status: CollapsiblePanelState['transitionStatus']) => {
        renderedStatuses.push(status);
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));

    await waitForAnimationFrame();
    await waitForAnimationFrame();

    expect(renderedStatuses).toContain('ending');
    expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
  });

  describe('server-side rendering', () => {
    it('suppresses the initial keyframe animation when rendered open', async () => {
      const { cleanup } = await renderToHtml({ scenario: 'ssr-open-class' });
      try {
        expect(screen.getByTestId('panel').style.animationName).toBe('none');
      } finally {
        cleanup();
      }
    });

    it('suppresses the initial keyframe animation from inline styles when rendered open', async () => {
      const { cleanup } = await renderToHtml({ scenario: 'ssr-open-inline' });
      try {
        const panel = screen.getByTestId('panel');
        expect(panel.style.animationName).toBe('none');
        expect(panel.style.animationDuration).toBe('100ms');
      } finally {
        cleanup();
      }
    });
  });
});
