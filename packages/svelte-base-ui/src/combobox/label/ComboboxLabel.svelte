<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { error } from '../../utils/log.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxLabelProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxLabelProps = $props();

  const store = useComboboxRootContext();
  const fieldCtx = useFieldRootContext();
  const defaultId = $derived(`${store.rootId}-label`);
  const resolvedId = $derived(resolveRenderedId({ id: idProp, render }, defaultId));
  let renderedId = $state<string | null | undefined>(undefined);

  const labelId = $derived(
    (render ? (renderedId !== undefined ? renderedId : resolvedId) : resolvedId) || undefined,
  );

  const idObserverAttachment: Attachment<HTMLElement> = (node) => {
    const sync = () => {
      const next = node.getAttribute('id');
      untrack(() => {
        renderedId = next;
      });
    };
    sync();
    if (typeof MutationObserver === 'undefined') {
      return () => {
        untrack(() => {
          renderedId = undefined;
        });
      };
    }
    const observer = new MutationObserver(sync);
    observer.observe(node, { attributes: true, attributeFilter: ['id'] });
    return () => {
      observer.disconnect();
      untrack(() => {
        renderedId = undefined;
      });
    };
  };

  $effect(() => {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    if (proc?.env?.NODE_ENV === 'production') {
      return;
    }
    if (!store.inputElement || store.inputInsidePopup) {
      return;
    }
    error(
      '<Combobox.Label> labels <Combobox.Trigger> only. When <Combobox.Input> is the form control, use a native <label> or <Field.Label> instead.',
    );
  });

  const label = createLabel({
    id: () => labelId,
    fallbackControlId: () =>
      store.triggerElement?.id ?? (store.inputInsidePopup ? store.inputId : undefined),
    native: () => false,
    setLabelId: (nextId) => store.setLabelId(nextId),
  });

  const renderProps = $derived([label.props, { id: resolvedId }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={fieldCtx.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={render ? idObserverAttachment : undefined}
  props={renderProps}
>
  {@render children?.()}
</Render>
