/**
 * SSR- and bundler-safe development environment check without requiring Node globals.
 */
export function isDev(): boolean {
  try {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    return proc !== undefined && proc.env?.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}
