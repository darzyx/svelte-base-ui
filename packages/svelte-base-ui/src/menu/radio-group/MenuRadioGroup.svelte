<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { setMenuRadioGroupContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuRadioGroupProps } from '../types.js';

  let {
    value = $bindable<any>(),
    defaultValue,
    onValueChange,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuRadioGroupProps = $props();

  const store = useMenuRootContext();

  const valueState = createControllableState<any>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'MenuRadioGroup',
    state: 'value',
  });

  const disabled = $derived(disabledProp || store.disabled);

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
      'aria-disabled': disabled ? 'true' : undefined,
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
