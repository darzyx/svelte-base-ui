<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import { useDrawerRootContext } from '../DrawerContext.svelte.js';
  import type { DrawerSwipeAreaProps, DrawerSwipeAreaState } from '../types.js';

  const swipeAreaMapping: StateAttributesMapping<DrawerSwipeAreaState> = {
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
    swipeDirection(value) {
      return { 'data-swipe-direction': value };
    },
  };

  let {
    swipeDirection: swipeDirectionProp,
    disabled = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerSwipeAreaProps = $props();

  const dialog = useDialogRootContext();
  const drawer = useDrawerRootContext();

  const swipeDirection = $derived(swipeDirectionProp ?? drawer.swipeDirection);
  let swiping = $state(false);
  let startX = 0;
  let startY = 0;

  function onpointerdown(event: PointerEvent): void {
    if (disabled || dialog.open || event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
    swiping = true;
  }

  function onpointermove(event: PointerEvent): void {
    if (!swiping || disabled) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const opened =
      (swipeDirection === 'up' && dy < -30) ||
      (swipeDirection === 'down' && dy > 30) ||
      (swipeDirection === 'left' && dx < -30) ||
      (swipeDirection === 'right' && dx > 30);

    if (opened) {
      swiping = false;
      dialog.setOpen(true, createChangeEventDetails(REASONS.swipe, event) as any);
    }
  }

  function onpointerup(): void {
    swiping = false;
  }

  const componentState = $derived<DrawerSwipeAreaState>({
    swiping,
    swipeDirection,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      onpointerdown,
      onpointermove,
      onpointerup,
      onpointercancel: onpointerup,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={swipeAreaMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
