import { describe, expect, it } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };
import * as BaseUI from './index.js';

type ExportEntry = string | { default?: string; svelte?: string; types?: string };

function resolveSourcePath(entry: ExportEntry): string {
  const target = typeof entry === 'string' ? entry : (entry.svelte ?? entry.default ?? '');
  return target.replace(/^\.\/dist\//, './');
}

describe('svelte-base-ui', () => {
  it('should resolve internals and auxiliary exports', async () => {
    const subpathExports = packageJson.exports as Record<string, ExportEntry>;
    const internalKeys = Object.keys(subpathExports).filter((key) =>
      key.startsWith('./internals/'),
    );

    await Promise.all(
      internalKeys.map(async (subpath) => {
        const sourcePath = resolveSourcePath(subpathExports[subpath]!);
        const mod = await import(/* @vite-ignore */ sourcePath);
        expect(mod, `${subpath} failed to resolve`).toBeDefined();
      }),
    );
  });

  it('should have the correct root exports', async () => {
    const subpathExports = packageJson.exports as Record<string, ExportEntry>;

    await Promise.all(
      Object.keys(subpathExports)
        .filter(
          (key) =>
            !['.', './package.json', './utils', './types'].includes(key) &&
            !key.startsWith('./unstable-') &&
            !key.startsWith('./internals/') &&
            !key.startsWith('./docs/'),
        )
        .map(async (subpath) => {
          const sourcePath = resolveSourcePath(subpathExports[subpath]!);
          const mod = await import(/* @vite-ignore */ sourcePath);

          Object.keys(mod).forEach((exportKey) => {
            expect(
              (BaseUI as Record<string, unknown>)[exportKey],
              `missing root export "${exportKey}" from ${subpath}`,
            ).not.toBeUndefined();
          });
        }),
    );
  });
});
