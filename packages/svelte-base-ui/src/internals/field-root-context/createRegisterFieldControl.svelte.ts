import { useFieldRootContext, type FieldControlRegistration } from './FieldRootContext.svelte.js';

export interface CreateRegisterFieldControlOptions {
  controlRef: { current: HTMLElement | null };
  id: () => string | undefined;
  value: () => unknown;
  getFormValue?: (() => unknown) | undefined;
  enabled?: () => boolean;
  name?: () => string | undefined;
}

/**
 * Svelte 5 port of upstream `useRegisterFieldControl`.
 */
export function createRegisterFieldControl(options: CreateRegisterFieldControlOptions): void {
  const field = useFieldRootContext();
  const source = Symbol('field-control');

  $effect.pre(() => {
    const enabled = options.enabled ? options.enabled() : true;
    if (!enabled) {
      field.registerFieldControl(source, undefined);
      return;
    }

    const registration: FieldControlRegistration = {
      controlRef: options.controlRef,
      id: options.id(),
      name: options.name?.(),
      value: options.value(),
      getValue: options.getFormValue,
    };

    field.registerFieldControl(source, registration);
  });

  $effect.pre(() => {
    return () => {
      field.registerFieldControl(source, undefined);
    };
  });
}
