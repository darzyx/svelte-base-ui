import { isHTMLElement, isShadowRoot } from '@floating-ui/utils/dom';
import { ownerDocument } from '../../utils/owner.js';
import { closest, getTarget } from '../../utils/shadowDom.js';
import { useLabelableContext } from './LabelableContext.svelte.js';

export interface CreateLabelParameters {
  id: () => string | undefined;
  fallbackControlId?: () => string | undefined;
  native?: () => boolean;
  setLabelId?: (id: string | undefined) => void;
  focusControl?: (event: MouseEvent, controlId: string | undefined) => void;
  /**
   * Whether the label also labels the control of an enclosing Field. Set to `false` for a
   * component that isn't a Field control, so its label doesn't replace the Field's.
   * @default true
   */
  labelsFieldControl?: () => boolean;
}

export function getControlById(label: Element, controlId: string): HTMLElement | null {
  let root: Node = label.getRootNode();
  while (isShadowRoot(root)) {
    const element = root.getElementById(controlId);
    if (element) {
      return element;
    }
    root = root.host.getRootNode();
  }
  return ownerDocument(label).getElementById(controlId);
}

/**
 * Shared label association and click-to-focus primitive matching upstream `useLabel`.
 * Supports native `<label>` elements as well as non-native `<div>` labels across Shadow DOM.
 */
export function createLabel(params: CreateLabelParameters) {
  const labelable = useLabelableContext();
  const isNative = $derived(params.native ? params.native() : false);
  const resolvedControlId = $derived(
    labelable.controlId ?? (params.fallbackControlId ? params.fallbackControlId() : undefined),
  );

  $effect.pre(() => {
    const id = params.id() || undefined;
    if (id === undefined) {
      return undefined;
    }
    const labelsField = params.labelsFieldControl ? params.labelsFieldControl() : true;
    if (labelsField) {
      labelable.setLabelId(id);
    }
    params.setLabelId?.(id);
    return () => {
      if (labelsField && labelable.labelId === id) {
        labelable.setLabelId(undefined);
      }
      params.setLabelId?.(undefined);
    };
  });

  function focusControl(event: MouseEvent): void {
    if (params.focusControl) {
      params.focusControl(event, resolvedControlId);
      return;
    }
    if (!resolvedControlId) {
      return;
    }
    const controlElement = getControlById(event.currentTarget as Element, resolvedControlId);
    if (isHTMLElement(controlElement)) {
      controlElement.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
    }
  }

  function handleInteraction(event: MouseEvent): void {
    const target = getTarget(event) as Node | null;
    if (closest(target, 'button,input,select,textarea')) {
      return;
    }
    // Prevent text selection when double clicking label.
    if (!event.defaultPrevented && event.detail > 1) {
      event.preventDefault();
    }
    if (isNative) {
      return;
    }
    focusControl(event);
  }

  const props = $derived<Record<string, any>>(
    isNative
      ? {
          id: params.id(),
          for: resolvedControlId,
          onmousedown: handleInteraction,
        }
      : {
          id: params.id(),
          onclick: handleInteraction,
          onpointerdown(event: PointerEvent) {
            event.preventDefault();
          },
        },
  );

  return {
    get props() {
      return props;
    },
  };
}
