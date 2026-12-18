import type { Snippet } from 'svelte';
import type {
  BaseUIChangeEventDetails,
  BaseUIComponentProps,
} from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { FieldRootState } from '../field/types.js';
import type {
  InputChangeEventDetails,
  InputChangeEventReason,
  InputProps,
  InputState,
} from '../input/types.js';

export interface PasswordFieldRootState extends FieldRootState {
  /**
   * Whether the password is currently revealed as plain text.
   */
  revealed: boolean;
}

export type PasswordFieldRootChangeEventReason =
  | typeof REASONS.none
  | typeof REASONS.formSubmit
  | typeof REASONS.formReset;

export type PasswordFieldRootChangeEventDetails =
  BaseUIChangeEventDetails<PasswordFieldRootChangeEventReason>;

export interface PasswordFieldRootProps {
  /**
   * The id of the input element.
   */
  id?: string | undefined;
  /**
   * Whether the password is currently revealed as plain text.
   *
   * To render an uncontrolled password field, use the `defaultRevealed` prop instead.
   */
  revealed?: boolean | undefined;
  /**
   * Whether the password is initially revealed as plain text.
   *
   * To render a controlled password field, use the `revealed` prop instead.
   * @default false
   */
  defaultRevealed?: boolean | undefined;
  /**
   * Callback fired when the password visibility is requested to change.
   * Besides the toggle, submitting the owning form hides the password (`'form-submit'`), and
   * resetting it restores the initial visibility (`'form-reset'`). When `revealed` is controlled,
   * a submit or reset is reported even if the visibility already matches.
   * To submit from code, call `form.requestSubmit()`: `form.submit()` fires no `submit` event, so
   * the password stays revealed. To prevent either change, call `eventDetails.cancel()`. Calling
   * `preventDefault()` on the form's event only cancels what the browser does, such as resetting
   * the values.
   */
  onRevealedChange?:
    | ((revealed: boolean, eventDetails: PasswordFieldRootChangeEventDetails) => void)
    | undefined;
  /**
   * Whether the component should ignore user interaction.
   * Applies to both the input and the toggle.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The parts of the password field.
   */
  children?: Snippet | undefined;
}

export interface PasswordFieldGroupState extends PasswordFieldRootState {}

export interface PasswordFieldGroupProps extends BaseUIComponentProps<
  'div',
  PasswordFieldGroupState,
  HTMLDivElement
> {}

export interface PasswordFieldInputState extends InputState {
  /**
   * Whether the password is currently revealed as plain text.
   */
  revealed: boolean;
}

export type PasswordFieldInputChangeEventReason = InputChangeEventReason;
export type PasswordFieldInputChangeEventDetails = InputChangeEventDetails;

export interface PasswordFieldInputProps<El extends HTMLElement = HTMLInputElement>
  extends
    Omit<InputProps<El>, 'type' | 'disabled' | 'class' | 'style' | 'render'>,
    Pick<
      BaseUIComponentProps<'input', PasswordFieldInputState, El>,
      'class' | 'style' | 'render'
    > {
  /**
   * The id of the input element.
   * The toggle's `aria-controls` follows it once the input mounts. To point it at the input in
   * server-rendered markup, set `id` on `PasswordField.Root` instead. Inside a Field, the Field's
   * id is used until hydration.
   */
  id?: string | undefined;
  /**
   * The browser autofill hint for the input.
   * Use `'new-password'` on sign-up or change-password forms so browsers and password managers
   * offer to generate one.
   * While the password is revealed, the input renders `autocomplete="off"` instead.
   * Set it here rather than on a `render` element, whose props take precedence.
   * @default 'current-password'
   */
  autocomplete?: InputProps<El>['autocomplete'] | undefined;
}

export interface PasswordFieldToggleState {
  /**
   * Whether the password is currently revealed as plain text.
   */
  revealed: boolean;
  /**
   * Whether the toggle should ignore user interaction.
   */
  disabled: boolean;
}

export interface PasswordFieldToggleProps extends Omit<
  BaseUIComponentProps<'button', PasswordFieldToggleState, HTMLButtonElement>,
  'type'
> {
  /**
   * Whether the component renders a native `<button>` element when replacing it via the `render`
   * prop. Set to `false` if the rendered element is not a button (e.g. `<span>`).
   * @default true
   */
  nativeButton?: boolean | undefined;
  /**
   * Whether the toggle should ignore user interaction.
   * Use the `disabled` prop on `PasswordField.Root` to disable the input as well.
   * @default false
   */
  disabled?: boolean | undefined;
}

export interface PasswordFieldToggleIndicatorState {
  /**
   * Whether the password is currently revealed as plain text.
   */
  revealed: boolean;
  /**
   * Whether the toggle should ignore user interaction.
   */
  disabled: boolean;
  /**
   * The transition status of the component.
   */
  transitionStatus: TransitionStatus;
}

export interface PasswordFieldToggleIndicatorProps extends BaseUIComponentProps<
  'span',
  PasswordFieldToggleIndicatorState,
  HTMLSpanElement
> {
  /**
   * The password state the indicator renders in.
   * Use `'on'` for the icon shown while the password is revealed (the toggle is pressed), and
   * `'off'` for the icon shown while it is hidden.
   * When omitted, the indicator always renders.
   */
  match?: 'on' | 'off' | undefined;
}
