import { isDev } from './env.js';

const loggedMessages = new Set<string>();

export function createLogOnce(severity: 'warn' | 'error', prefix?: string) {
  return (...messages: string[]): void => {
    if (!isDev()) {
      return;
    }
    const joined = messages.join(' ');
    const message = prefix ? `${prefix}: ${joined}` : joined;
    const key = `${severity}:${message}`;
    if (!loggedMessages.has(key)) {
      loggedMessages.add(key);
      console[severity](message);
    }
  };
}

export const warn = createLogOnce('warn', 'Base UI');
export const error = createLogOnce('error', 'Base UI');

export function clearLoggedMessages(): void {
  loggedMessages.clear();
}
