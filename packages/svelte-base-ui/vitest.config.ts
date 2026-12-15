import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { playwright } from '@vitest/browser-playwright';

export default defineConfig({
  plugins: [svelte()],
  optimizeDeps: {
    include: [
      '@floating-ui/dom',
      '@floating-ui/utils',
      '@floating-ui/utils/dom',
      '@testing-library/svelte',
      '@testing-library/user-event',
    ],
  },
  test: {
    projects: [
      {
        extends: true,
        plugins: [svelteTesting()],
        resolve: {
          conditions: ['browser'],
        },
        test: {
          name: 'unit',
          environment: 'jsdom',
          globals: true,
          testTimeout: 15000,
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.browser.test.ts', 'src/**/*.ssr.test.ts'],
          setupFiles: ['./src/test/setup-unit.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'ssr',
          environment: 'node',
          globals: true,
          include: ['src/**/*.ssr.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser-chromium',
          globals: true,
          include: ['src/**/*.browser.test.ts'],
          setupFiles: ['./src/test/setup-browser.ts'],
          browser: {
            enabled: true,
            headless: true,
            viewport: { width: 1280, height: 720 },
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'browser-webkit',
          globals: true,
          include: ['src/**/*.browser.test.ts'],
          setupFiles: ['./src/test/setup-browser.ts'],
          browser: {
            enabled: true,
            headless: true,
            viewport: { width: 1280, height: 720 },
            provider: playwright(),
            instances: [{ browser: 'webkit' }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'browser-firefox',
          globals: true,
          include: ['src/**/*.browser.test.ts'],
          setupFiles: ['./src/test/setup-browser.ts'],
          browser: {
            enabled: true,
            headless: true,
            viewport: { width: 1280, height: 720 },
            provider: playwright(),
            instances: [{ browser: 'firefox' }],
          },
        },
      },
    ],
  },
});
