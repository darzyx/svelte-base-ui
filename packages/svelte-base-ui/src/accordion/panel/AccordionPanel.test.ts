import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { render, screen } from '@testing-library/svelte';
import { Accordion } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import AccordionItemWrapper from '../__fixtures__/AccordionItemWrapper.svelte';
import AccordionPanelUpstreamHost from './__fixtures__/AccordionPanelUpstreamHost.svelte';

const PANEL_CONTENT = 'This is panel content';

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-acc-panel-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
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

describe('<Accordion.Panel />', () => {
  describeConformance(Accordion.Panel, () => ({
    wrapper: AccordionItemWrapper,
    componentProps: { keepMounted: true },
    refInstanceof: window.HTMLDivElement,
  }));

  it('warns when a panel enables hiddenUntilFound and disables keepMounted', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(AccordionPanelUpstreamHost, { scenario: 'warn-hidden-until-found' });

      expect(warnSpy).toHaveBeenCalledWith(
        'Base UI: The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.',
      );
      expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
    } finally {
      warnSpy.mockRestore();
    }
  });

  describe('server-side rendering', () => {
    it('suppresses the initial keyframe animation from inline styles when rendered open', async () => {
      const filename = getSvelteComponentFilename(AccordionPanelUpstreamHost)!;
      const server = await getSsrServer();
      let rendered: { body: string };
      vi.stubGlobal('window', undefined);
      try {
        const [{ render: ssrRender }, ssrMod] = await Promise.all([
          server.ssrLoadModule('svelte/server'),
          server.ssrLoadModule(filename),
        ]);
        rendered = ssrRender(ssrMod.default, { props: { scenario: 'ssr-inline' } });
      } finally {
        vi.unstubAllGlobals();
      }
      const container = document.createElement('div');
      container.innerHTML = rendered.body;
      document.body.appendChild(container);
      try {
        const panel = screen.getByTestId('panel');
        expect(panel.style.animationName).toBe('none');
        expect(panel.style.animationDuration).toBe('100ms');
      } finally {
        container.remove();
      }
    });
  });

  it('passes root keepMounted to closed panels', () => {
    render(AccordionPanelUpstreamHost, { scenario: 'root-keep-mounted' });

    expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('hidden');
  });

  it('passes root hiddenUntilFound to closed panels and allows panel overrides', () => {
    render(AccordionPanelUpstreamHost, { scenario: 'root-hidden-until-found-override' });

    expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
    expect(screen.queryByText('Overridden panel')).toBe(null);
  });
});
