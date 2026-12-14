/**
 * SSR- and bundler-safe development environment check without requiring Node globals.
 */
export function isDev(): boolean {
  try {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    if (proc !== undefined && proc.env?.NODE_ENV !== undefined) {
      return proc.env.NODE_ENV !== 'production';
    }
    const meta = (import.meta as { env?: { DEV?: boolean; MODE?: string } }).env;
    if (meta && typeof meta.DEV === 'boolean') {
      return meta.DEV;
    }
    return false;
  } catch {
    return false;
  }
}
