import { DEV } from 'esm-env';

/**
 * SSR- and bundler-safe development environment check without requiring Node globals.
 */
export function isDev(): boolean {
  try {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    if (proc !== undefined && proc.env?.NODE_ENV !== undefined) {
      return proc.env.NODE_ENV !== 'production';
    }
    return DEV;
  } catch {
    return false;
  }
}
