<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabel } from '../../internals/labelable-provider/index.js';
  import { getDefaultLabelId } from '../utils.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectLabelProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectLabelProps = $props();

  const store = useSelectRootContext();
  const fieldCtx = useFieldRootContext();

  const generatedId = $props.id();
  const defaultLabelId = $derived(getDefaultLabelId(store.triggerId) ?? `${generatedId}-label`);
  let renderedId = $state<string | null | undefined>(undefined);

  const labelId = $derived(
    (render ? (renderedId !== undefined ? renderedId : defaultLabelId) : defaultLabelId) ||
      undefined,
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

  let registeredLabelId: string | undefined;

  const label = createLabel({
    id: () => labelId,
    fallbackControlId: () => store.triggerElement?.id ?? store.triggerId,
    native: () => false,
    setLabelId: (nextId) => {
      if (nextId === undefined) {
        const prevRegistered = registeredLabelId;
        registeredLabelId = undefined;
        if (prevRegistered !== undefined) {
          store.setLabelId((prev) => (prev === prevRegistered ? undefined : prev));
        }
      } else {
        registeredLabelId = nextId;
        store.setLabelId(nextId);
      }
    },
    focusControl() {
      if (!store.disabled) {
        store.triggerElement?.focus({ focusVisible: true } as Parameters<HTMLElement['focus']>[0]);
      }
    },
  });

  const restWithoutId = $derived.by(() => {
    const copy = { ...restProps } as Record<string, any>;
    delete copy.id;
    return copy;
  });

  const renderProps = $derived([label.props, { id: defaultLabelId }, restWithoutId]);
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
