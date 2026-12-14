<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { isDev } from '../../utils/env.js';
  import { warn } from '../../utils/log.js';
  import { setAccordionRootContext } from './AccordionRootContext.svelte.js';
  import type {
    AccordionRootChangeEventDetails,
    AccordionRootProps,
    AccordionRootState,
    AccordionValue,
  } from '../types.js';

  const rootStateAttributesMapping: StateAttributesMapping<AccordionRootState<any>> = {
    value: () => null,
  };

  let {
    disabled = false,
    hiddenUntilFound: hiddenUntilFoundProp,
    keepMounted: keepMountedProp,
    loopFocus: _loopFocus,
    onValueChange,
    multiple = false,
    orientation = 'vertical',
    value = $bindable<AccordionValue<Value> | undefined>(),
    defaultValue: defaultValueProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: AccordionRootProps<Value> = $props();

  if (isDev()) {
    $effect(() => {
      if (hiddenUntilFoundProp && keepMountedProp === false) {
        warn(
          'The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.',
        );
      }
    });
  }

  const valueState = createControllableState<AccordionValue<Value>>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => (defaultValueProp ? [...defaultValueProp] : []),
    name: 'Accordion',
    state: 'value',
  });

  function handleValueChange(
    newValue: Value,
    nextOpen: boolean,
    details: AccordionRootChangeEventDetails,
  ): void {
    const current = valueState.current;
    let nextValue: AccordionValue<Value>;
    if (!multiple) {
      nextValue = Object.is(current[0], newValue) ? [] : [newValue];
    } else if (nextOpen) {
      nextValue = [...current, newValue];
    } else {
      nextValue = current.filter((v) => !Object.is(v, newValue));
    }

    onValueChange?.(nextValue, details);
    if (details.isCanceled) {
      return;
    }
    valueState.set(nextValue);
  }

  // Track item order in DOM for Accordion.Item `data-index`
  const itemSet = new Set<HTMLElement>();
  let orderedItems = $state.raw<HTMLElement[]>([]);

  function syncItems(): void {
    orderedItems = Array.from(itemSet).sort((a, b) => {
      if (a === b) return 0;
      const pos = a.compareDocumentPosition(b);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  function registerItem(element: HTMLElement): () => void {
    untrack(() => {
      itemSet.add(element);
      syncItems();
    });
    return () => {
      untrack(() => {
        itemSet.delete(element);
        syncItems();
      });
    };
  }

  function getItemIndex(element: HTMLElement | null): number {
    if (!element) return -1;
    return orderedItems.indexOf(element);
  }

  const componentState = $derived<AccordionRootState<Value>>({
    value: valueState.current,
    disabled,
    orientation,
  });

  setAccordionRootContext<Value>({
    get value() {
      return valueState.current;
    },
    get disabled() {
      return disabled;
    },
    get hiddenUntilFound() {
      return hiddenUntilFoundProp ?? false;
    },
    get keepMounted() {
      return keepMountedProp ?? false;
    },
    get state() {
      return componentState;
    },
    handleValueChange,
    registerItem,
    getItemIndex,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={rootStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
