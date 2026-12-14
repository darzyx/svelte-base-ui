import os from 'node:os';
import path from 'node:path';
import { hydrate, unmount, type Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { expect, vi } from 'vitest';

let ssrServerPromise: Promise<ViteDevServer> | null = null;

function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
      },
      optimizeDeps: {
        noDiscovery: true,
      },
      ssr: {
        external: true,
        optimizeDeps: {
          noDiscovery: true,
        },
      },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

/**
 * Extracts the source filename attached by Svelte 5 dev compiler (`Component[FILENAME]`).
 */
export function getSvelteComponentFilename(component: Component<any, any, any>): string | null {
  for (const sym of Object.getOwnPropertySymbols(component)) {
    if (sym.description === 'filename') {
      const value = (component as unknown as Record<symbol, unknown>)[sym];
      if (typeof value === 'string' && value.length > 0) {
        return path.isAbsolute(value) ? value : path.resolve(process.cwd(), value);
      }
    }
  }
  return null;
}

export interface HydrateComponentOptions {
  /**
   * Client-compiled component to hydrate.
   */
  component: Component<any, any, any>;
  /**
   * Props passed identically to both SSR and client `hydrate()`.
   * Any Svelte components nested inside `props` (such as `component` or `wrapper` on
   * `ConformanceHost`) are automatically loaded in SSR mode via their dev `[FILENAME]` symbol.
   */
  props?: Record<string, any>;
  /**
   * When `true`, skips asserting that every SSR element `id` persists identically after
   * post-hydration effects run (e.g. popup-only Autocomplete hidden inputs whose `name`/`id`
   * intentionally transition once client mount confirms no outside `<Input>` exists).
   */
  allowPostHydrationIdChange?: boolean;
}

export interface HydrateResult {
  container: HTMLDivElement;
  ssrHtml: string;
  cleanup: () => void;
}

async function resolveSsrProps(
  server: ViteDevServer,
  props: Record<string, any>,
): Promise<Record<string, any>> {
  const out: Record<string, any> = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'function') {
      const filename = getSvelteComponentFilename(value as Component<any, any, any>);
      if (filename) {
        const mod = await server.ssrLoadModule(filename);
        out[key] = mod.default;
        continue;
      }
    }
    out[key] = value;
  }
  return out;
}

function collectElementIds(root: Element): string[] {
  return Array.from(root.querySelectorAll('[id]'))
    .map((el) => el.getAttribute('id'))
    .filter((id): id is string => Boolean(id));
}

/**
 * Performs a real server-side render via `svelte/server` (using server-compiled `.svelte` modules)
 * followed by client `hydrate()` into that exact SSR markup, asserting:
 * - Zero `console.warn` calls (catches hydration mismatches / `{@html}` hash warnings).
 * - Zero `console.error` calls.
 * - Zero duplicate DOM `id` attributes.
 * - Identical element `id`s before and after hydration (stable `$props.id()`).
 */
export async function renderAndHydrate(options: HydrateComponentOptions): Promise<HydrateResult> {
  const filename = getSvelteComponentFilename(options.component);
  if (!filename) {
    throw new Error(
      'renderAndHydrate: could not locate Svelte dev [FILENAME] symbol on component.',
    );
  }

  const server = await getSsrServer();
  const [{ render: ssrRender }, ssrMod] = await Promise.all([
    server.ssrLoadModule('svelte/server'),
    server.ssrLoadModule(filename),
  ]);
  const SsrComponent = ssrMod.default;
  const clientProps = options.props ?? {};
  const ssrProps = await resolveSsrProps(server, clientProps);

  const rendered = ssrRender(SsrComponent, { props: ssrProps });
  const container = document.createElement('div');
  container.innerHTML = rendered.body;
  document.body.appendChild(container);

  const ssrIds = collectElementIds(container);
  expect(new Set(ssrIds).size, `Duplicate id attributes in SSR HTML: ${ssrIds.join(', ')}`).toBe(
    ssrIds.length,
  );

  const warnStacks: string[] = [];
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
    warnStacks.push(new Error().stack ?? '');
  });
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

  let instance: Record<string, any> | null = null;
  try {
    instance = hydrate(options.component, {
      target: container,
      props: clientProps,
    });

    expect(
      warnSpy,
      `Expected zero hydration warnings${warnStacks.length ? `\n${warnStacks[0]}` : ''}`,
    ).not.toHaveBeenCalled();
    expect(errorSpy, 'Expected zero hydration errors').not.toHaveBeenCalled();

    const hydratedIds = collectElementIds(container);
    expect(
      new Set(hydratedIds).size,
      `Duplicate id attributes after hydration: ${hydratedIds.join(', ')}`,
    ).toBe(hydratedIds.length);
    if (!options.allowPostHydrationIdChange) {
      for (const id of ssrIds) {
        expect(hydratedIds).toContain(id);
      }
    }
  } catch (err) {
    if (instance) {
      void unmount(instance);
      instance = null;
    }
    container.remove();
    throw err;
  } finally {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  }

  return {
    container,
    ssrHtml: rendered.body,
    cleanup() {
      if (instance) {
        void unmount(instance);
        instance = null;
      }
      container.remove();
    },
  };
}
