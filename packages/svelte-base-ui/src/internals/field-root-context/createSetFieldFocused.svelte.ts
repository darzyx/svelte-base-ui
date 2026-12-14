import { useFieldRootContext } from './FieldRootContext.svelte.js';

/**
 * Svelte 5 port of upstream `useSetFieldFocused`.
 * Tracks which control owns the field's focused state and releases it automatically when
 * that control becomes disabled or unmounts (since browsers do not fire `blur` in those cases).
 */
export function createSetFieldFocused(
  getDisabled: () => boolean | undefined,
  getFocusTarget: () => Element | null,
  onFocusedChange?: ((focused: boolean) => void) | undefined,
): (focused: boolean) => void {
  const field = useFieldRootContext();

  function setFieldFocused(focused: boolean): void {
    const disabled = getDisabled();
    if (focused ? !disabled : field.focusOwnerRef.current === setFieldFocused) {
      field.focusOwnerRef.current = focused ? setFieldFocused : undefined;
      onFocusedChange?.(focused);
      field.setFocused(focused);
    }
  }

  $effect.pre(() => {
    // Re-run when disabled or target element changes
    void getDisabled();
    const el = getFocusTarget();
    const root = el?.getRootNode() as Document | ShadowRoot | undefined;
    if (el && root?.activeElement === el) {
      setFieldFocused(true);
    }
    return () => {
      setFieldFocused(false);
    };
  });

  return setFieldFocused;
}
