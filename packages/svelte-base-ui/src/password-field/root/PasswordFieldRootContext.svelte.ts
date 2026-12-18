import { createContext } from 'svelte';
import type {
  PasswordFieldRootChangeEventReason,
  PasswordFieldRootState,
} from '../types.js';

export interface PasswordFieldRootContextValue {
  /**
   * The Root's state, the single source of truth for the visibility, the disabled state and the
   * Field state that every part reads.
   */
  readonly state: PasswordFieldRootState;
  /**
   * Requests a visibility change for the reason: the toggle flips it, a form submit hides it and a
   * form reset restores the initial visibility. Runs `onRevealedChange` and respects cancellation.
   */
  requestRevealed: (
    reason: PasswordFieldRootChangeEventReason,
    event: Event,
    trigger?: Element,
  ) => void;
  /**
   * The id the input renders with, used by the toggle's `aria-controls`.
   */
  readonly inputId: string | undefined;
  /**
   * The id the input falls back to: Root's `id`, or a generated one outside a Field. The input's
   * Field control logic resolves it against a surrounding Field.
   */
  readonly fallbackInputId: string | undefined;
  /**
   * Publishes an id set on the input or its render element, so `inputId` follows it.
   */
  setRenderedInputId: (id: string | undefined) => void;
  /**
   * The native input, which the toggle reads to keep focus on it.
   */
  readonly inputRef: { current: HTMLInputElement | null };
}

const [getPasswordFieldRootInternal, setPasswordFieldRootInternal] =
  createContext<PasswordFieldRootContextValue>();

export function setPasswordFieldRootContext(value: PasswordFieldRootContextValue): void {
  setPasswordFieldRootInternal(value);
}

export function usePasswordFieldRootContext(): PasswordFieldRootContextValue {
  try {
    const context = getPasswordFieldRootInternal();
    if (context === undefined) {
      throw new Error(
        'Base UI: PasswordFieldRootContext is missing. PasswordField parts must be placed within <PasswordField.Root>.',
      );
    }
    return context;
  } catch {
    throw new Error(
      'Base UI: PasswordFieldRootContext is missing. PasswordField parts must be placed within <PasswordField.Root>.',
    );
  }
}
