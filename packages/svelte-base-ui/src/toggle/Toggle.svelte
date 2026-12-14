<script lang="ts" generics="Value extends string = string">
  import type { BaseUIEvent } from '../types/index.js';
  import { Render } from '../use-render/index.js';
  import { createControllableState } from '../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../internals/reasons.js';
  import { createButton } from '../internals/use-button/index.js';
  import { createCompositeItem } from '../internals/composite/index.js';
  import { useToggleGroupContext } from '../toggle-group/ToggleGroupContext.svelte.js';
  import type { ToolbarRootItemMetadata } from '../toolbar/types.js';
  import { isDev } from '../utils/env.js';
  import { error } from '../utils/log.js';
  import type { ToggleProps, ToggleState } from './types.js';

  let {
    defaultPressed = false,
    disabled: disabledProp = false,
    form: _form,
    onPressedChange,
    pressed = $bindable<boolean | undefined>(),
    type: _type,
    value: valueProp,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToggleProps<Value> = $props();

  const generatedId = $props.id();
  const value = $derived((valueProp || generatedId) as Value);

  const groupContext = useToggleGroupContext();
  const disabled = $derived(Boolean(disabledProp || groupContext?.disabled));

  if (isDev()) {
    $effect(() => {
      if (groupContext && valueProp === undefined && groupContext.isValueInitialized) {
        error(
          'A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop.',
          'This will cause issues between the Toggle Group and Toggle values.',
          'Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.',
        );
      }
    });
  }

  const controlledPressed = $derived(
    groupContext ? groupContext.value.indexOf(value) > -1 : pressed,
  );

  const pressedState = createControllableState<boolean>({
    prop: () => controlledPressed,
    onPropWrite: (next) => {
      if (!groupContext) {
        pressed = next;
      }
    },
    defaultValue: () => Boolean(defaultPressed),
    name: 'Toggle',
    state: 'pressed',
  });

  const compositeItem = createCompositeItem<ToolbarRootItemMetadata>({
    optional: true,
    metadata: () => ({ disabled, focusableWhenDisabled: false }),
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  function handleClick(event: BaseUIEvent<MouseEvent>): void {
    const nextPressed = !pressedState.current;
    const details = createChangeEventDetails(REASONS.none, event);

    onPressedChange?.(nextPressed, details);
    if (details.isCanceled) {
      return;
    }

    if (value && groupContext) {
      groupContext.setGroupValue(value, nextPressed, details);
    }

    if (details.isCanceled) {
      return;
    }

    pressedState.set(nextPressed);
  }

  const componentState = $derived<ToggleState>({
    disabled,
    pressed: pressedState.current,
  });

  const renderProps = $derived([
    groupContext ? compositeItem.getProps() : undefined,
    {
      'aria-pressed': pressedState.current,
      onclick: handleClick,
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
