<script lang="ts">
  import { isHTMLElement, isShadowRoot } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { useFieldItemContext } from '../item/FieldItemContext.svelte.js';
  import { ownerDocument } from '../../utils/owner.js';
  import type { FieldLabelProps } from '../types.js';

  let {
    id: idProp,
    nativeLabel = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: FieldLabelProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const field = useFieldRootContext();
  const fieldItem = useFieldItemContext();
  const labelable = useLabelableContext();

  const componentState = $derived({
    ...field.state,
    disabled: field.disabled || fieldItem.disabled,
  });

  $effect.pre(() => {
    labelable.setLabelId(id);
    return () => {
      if (labelable.labelId === id) {
        labelable.setLabelId(undefined);
      }
    };
  });

  function getControlById(label: Element, controlId: string): HTMLElement | null {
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

  function handleInteraction(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button,input,select,textarea')) {
      return;
    }

    // Prevent text selection when double clicking label.
    if (!event.defaultPrevented && event.detail > 1) {
      event.preventDefault();
    }

    if (nativeLabel) {
      return;
    }

    const controlId = labelable.controlId;
    if (!controlId) {
      return;
    }
    const controlElement = getControlById(event.currentTarget as Element, controlId);
    if (isHTMLElement(controlElement)) {
      controlElement.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
    }
  }

  const labelProps = $derived(
    nativeLabel
      ? {
          id,
          for: labelable.controlId ?? undefined,
          onmousedown: handleInteraction,
        }
      : {
          id,
          onclick: handleInteraction,
          onpointerdown(event: PointerEvent) {
            event.preventDefault();
          },
        },
  );

  const renderProps = $derived([labelProps, restProps]);
</script>

<Render
  defaultTagName={nativeLabel ? 'label' : 'div'}
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
