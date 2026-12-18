import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Fieldset } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import FieldsetLegendHost from './__fixtures__/FieldsetLegendHost.svelte';

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-fieldset-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, hmr: false },
      optimizeDeps: { noDiscovery: true },
      ssr: { external: true, optimizeDeps: { noDiscovery: true } },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

async function renderSsrToDom(component: Component<any, any, any>, props: Record<string, any>) {
  const filename = getSvelteComponentFilename(component);
  if (!filename) {
    throw new Error('Could not resolve component filename for SSR');
  }
  const server = await getSsrServer();
  const [{ render: ssrRender }, ssrMod] = await Promise.all([
    server.ssrLoadModule('svelte/server'),
    server.ssrLoadModule(filename),
  ]);
  const rendered = ssrRender(ssrMod.default, { props });
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);
  let instance: Record<string, any> | null = null;
  return {
    container,
    hydrateClient() {
      instance = hydrate(component, { target: container, props });
    },
    cleanup() {
      if (instance) {
        void unmount(instance);
        instance = null;
      }
      container.remove();
    },
  };
}

describe('<Fieldset.Legend />', () => {
  describeConformance(Fieldset.Legend, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Fieldset.Root,
    renderTag: 'div',
  }));

  it('should set aria-labelledby on the fieldset automatically', () => {
    render(FieldsetLegendHost, { scenario: 'auto-labelledby' });

    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      screen.getByTestId('legend').id,
    );
  });

  it('should set aria-labelledby on the fieldset with custom id', () => {
    render(FieldsetLegendHost, { scenario: 'custom-id' });

    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-id');
  });

  it('reflects the disabled state', () => {
    render(FieldsetLegendHost, { scenario: 'disabled' });

    expect(screen.getByTestId('legend')).toHaveAttribute('data-disabled');
  });

  it('updates and clears the legend association', async () => {
    render(FieldsetLegendHost, { scenario: 'update-and-clear' });

    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-a');
    await fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
    expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-b');
    await fireEvent.click(screen.getByRole('button', { name: 'Remove legend' }));
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
  });

  it('throws a descriptive error when rendered outside <Fieldset.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(FieldsetLegendHost, { scenario: 'outside-root' })).toThrow(
        'Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('does not set `aria-labelledby` during SSR when legend is absent', async () => {
    const ssr = await renderSsrToDom(FieldsetLegendHost, { scenario: 'ssr-absent' });
    try {
      expect(screen.getByTestId('fieldset')).not.toHaveAttribute('aria-labelledby');
    } finally {
      ssr.cleanup();
    }
  });

  it('sets `aria-labelledby` after hydration without a custom legend id', async () => {
    const ssr = await renderSsrToDom(FieldsetLegendHost, { scenario: 'ssr-hydrate' });
    try {
      const fieldset = screen.getByTestId('fieldset');
      const legend = screen.getByTestId('legend');

      expect(legend.id).not.toBe('');
      expect(fieldset).not.toHaveAttribute('aria-labelledby');

      ssr.hydrateClient();

      await waitFor(() => {
        expect(screen.getByTestId('fieldset')).toHaveAttribute('aria-labelledby', legend.id);
      });
    } finally {
      ssr.cleanup();
    }
  });

  describe('prop: id', () => {
    it('does not reference a missing id when given an empty id', async () => {
      const { rerender } = render(FieldsetLegendHost, {
        scenario: 'dynamic-id',
        customLegendId: '',
      });

      expect(screen.getByText('Legend')).not.toHaveAttribute('id');
      expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');

      await rerender({ scenario: 'dynamic-id', customLegendId: undefined });

      const generatedId = screen.getByText('Legend').getAttribute('id');
      expect(generatedId).toBeTruthy();
      expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', generatedId!);
    });
  });
});
