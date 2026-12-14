<script lang="ts" generics="Value extends string = string">
  import { Render } from '../use-render/index.js';
  import { createControllableState } from '../internals/createControllableState.svelte.js';
  import { createCompositeRoot } from '../internals/composite/index.js';
  import { useToolbarRootContext } from '../toolbar/root/ToolbarRootContext.svelte.js';
  import { useToolbarGroupContext } from '../toolbar/group/ToolbarGroupContext.svelte.js';
  import { setToggleGroupContext } from './ToggleGroupContext.svelte.js';
  import type {
    ToggleGroupChangeEventDetails,
    ToggleGroupProps,
    ToggleGroupState,
  } from './types.js';

  let {
    defaultValue: defaultValueProp,
    disabled: disabledProp = false,
    loopFocus = true,
    onValueChange,
    orientation = 'horizontal',
    multiple = false,
    value = $bindable<readonly Value[] | undefined>(),
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ToggleGroupProps<Value> = $props();

  const toolbarContext = useToolbarRootContext(true);
  const toolbarGroupContext = useToolbarGroupContext();

  const disabled = $derived(
    Boolean(toolbarContext?.disabled) || Boolean(toolbarGroupContext?.disabled) || disabledProp,
  );

  const valueState = createControllableState<readonly Value[]>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => (defaultValueProp ? [...defaultValueProp] : []),
    name: 'ToggleGroup',
    state: 'value',
  });

  const isValueInitialized = $derived(valueState.isControlled || defaultValueProp !== undefined);

  function setGroupValue(
    newValue: Value,
    nextPressed: boolean,
    eventDetails: ToggleGroupChangeEventDetails,
  ): void {
    const current = valueState.current;
    let newGroupValue: Value[];
    if (multiple) {
      newGroupValue = current.slice();
      if (nextPressed) {
        if (!newGroupValue.includes(newValue)) {
          newGroupValue.push(newValue);
        }
      } else {
        const idx = newGroupValue.indexOf(newValue);
        if (idx !== -1) {
          newGroupValue.splice(idx, 1);
        }
      }
    } else {
      newGroupValue = nextPressed ? [newValue] : [];
    }

    onValueChange?.(newGroupValue, eventDetails);

    if (eventDetails.isCanceled) {
      return;
    }

    valueState.set(newGroupValue);
  }

  let rootEl = $state.raw<HTMLDivElement | null>(null);

  const composite = toolbarContext
    ? null
    : createCompositeRoot({
        orientation: () => orientation,
        loopFocus: () => loopFocus,
        enableHomeAndEndKeys: () => true,
        getRootElement: () => rootEl,
      });

  setToggleGroupContext<Value>({
    get disabled() {
      return disabled;
    },
    setGroupValue,
    get value() {
      return valueState.current;
    },
    get isValueInitialized() {
      return isValueInitialized;
    },
  });

  const componentState = $derived<ToggleGroupState>({
    disabled,
    multiple,
    orientation,
  });

  const renderProps = $derived([composite?.props, { role: 'group' }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    rootEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
