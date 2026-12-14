import { isDev } from './env.js';

const loggedMessages = new Set<string>();

export function warn(...messages: string[]): void {
  if (!isDev()) {
    return;
  }
  const message = `Base UI: ${messages.join(' ')}`;
  if (!loggedMessages.has(message)) {
    loggedMessages.add(message);
    console.warn(message);
  }
}

export function error(...messages: string[]): void {
  if (!isDev()) {
    return;
  }
  const message = `Base UI: ${messages.join(' ')}`;
  if (!loggedMessages.has(message)) {
    loggedMessages.add(message);
    console.error(message);
  }
}

export function clearLoggedMessages(): void {
  loggedMessages.clear();
}
