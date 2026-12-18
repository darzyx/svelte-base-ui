import { createContext } from 'svelte';

export interface PasswordFieldToggleContextValue {
  /**
   * Whether the toggle should ignore user interaction.
   */
  readonly disabled: boolean;
}

const [getPasswordFieldToggleInternal, setPasswordFieldToggleInternal] =
  createContext<PasswordFieldToggleContextValue>();

export function setPasswordFieldToggleContext(value: PasswordFieldToggleContextValue): void {
  setPasswordFieldToggleInternal(value);
}

export function usePasswordFieldToggleContext(): PasswordFieldToggleContextValue | undefined {
  try {
    return getPasswordFieldToggleInternal();
  } catch {
    return undefined;
  }
}
