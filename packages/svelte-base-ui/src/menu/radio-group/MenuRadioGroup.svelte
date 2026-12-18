<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setMenuGroupContext,
    setMenuRadioGroupContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import { createFilterGroup } from '../filter/createFilterGroup.svelte.js';
  import type { MenuRadioGroupProps } from '../types.js';

  let {
    value = $bindable<Value | undefined>(),
    defaultValue,
    onValueChange,
    disabled: disabledProp = false,
    hidden: hiddenProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuRadioGroupProps<Value> = $props();

  const store = useMenuRootContext(true);
  const filterGroup = createFilterGroup(store);

  const valueState = createControllableState<Value | undefined>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'MenuRadioGroup',
    state: 'value',
  });

  const disabled = $derived(disabledProp || (store?.disabled ?? false));
  let labelId = $state<string | undefined>(undefined);

  setMenuGroupContext({
    setLabelId(id) {
      untrack(() => {
        labelId = id;
      });
    },
    clearLabelId(id) {
      untrack(() => {
        if (labelId === id) {
          labelId = undefined;
        }
      });
    },
  });

  setMenuRadioGroupContext({
    get value() {
      return valueState.current;
    },
    get disabled() {
      return disabled;
    },
    selectValue(val: any, event: Event) {
      if (disabled) return;
      const details = createChangeEventDetails(
        REASONS.itemPress,
        event as MouseEvent | PointerEvent | KeyboardEvent,
      );
      onValueChange?.(val, details);
      if (!details.isCanceled) {
        valueState.set(val);
      }
    },
  });

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      role: 'group',
      'aria-labelledby': labelId,
      'aria-disabled': disabled ? 'true' : undefined,
      hidden: filterGroup.hidden || hiddenProp || undefined,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
