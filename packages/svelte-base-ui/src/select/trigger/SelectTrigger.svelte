<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains } from '../../floating/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { createOpenInteractionType } from '../../utils/popups/createOpenInteractionType.svelte.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectTriggerProps, SelectTriggerState } from '../types.js';

  let {
    id: idProp,
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectTriggerProps = $props();

  const store = useSelectRootContext();
  const fieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();

  const disabled = $derived(disabledProp || store.disabled);
  const placeholder = $derived(store.isEmpty());

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const interactionTracker = createOpenInteractionType(
    () => store.open,
    (type) => {
      if (type != null) {
        store.openMethod = type;
      }
    },
  );

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    store.setOpen(
      !store.open,
      createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget as HTMLElement),
    );
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!store.open) {
        store.setOpenHighlightFallback(event.key === 'ArrowUp' ? 'last' : 'first');
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, event.currentTarget as HTMLElement),
        );
      }
    }
  }

  function onfocus(): void {
    fieldCtx.setFocused(true);
  }

  function onblur(event: FocusEvent): void {
    const next = event.relatedTarget as Element | null;
    if (
      contains(store.popupElement, next) ||
      contains(store.positionerElement, next)
    ) {
      return;
    }
    fieldCtx.setFocused(false);
    fieldCtx.setTouched(true);
    if (fieldCtx.validationMode === 'onBlur') {
      fieldCtx.validation.commit(store.value);
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setTriggerElement(node);
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      cleanupButton?.();
      untrack(() => {
        if (store.triggerElement === node) {
          store.setTriggerElement(null);
        }
      });
    };
  };

  const labelledBy = $derived(store.labelId ?? labelableCtx.labelId);

  const componentState = $derived<SelectTriggerState>({
    ...fieldCtx.state,
    open: store.open,
    disabled,
    readOnly: store.readOnly,
    placeholder,
  });

  const renderProps = $derived([
    interactionTracker.triggerProps,
    {
      id: idProp ?? store.triggerId,
      type: nativeButton ? 'button' : undefined,
      role: 'combobox',
      'aria-haspopup': 'listbox' as const,
      'aria-expanded': store.open ? 'true' : 'false',
      'aria-controls': store.mounted ? store.floatingId : undefined,
      'aria-labelledby': labelledBy,
      'aria-required': store.required ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      'data-placeholder': placeholder ? '' : undefined,
      onclick,
      onkeydown,
      onfocus,
      onblur,
    },
    restProps,
    button.getButtonProps,
    (props: Record<string, any>) => fieldCtx.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
