<script lang="ts">
  import MenuPositioner from '../../menu/positioner/MenuPositioner.svelte';
  import { useMenuRootContext } from '../../menu/MenuContext.svelte.js';
  import { useContextMenuRootContext } from '../ContextMenuContext.svelte.js';
  import type { ContextMenuPositionerProps } from '../types.js';

  let {
    anchor: anchorProp,
    positionMethod: positionMethodProp,
    side: sideProp,
    align: alignProp,
    sideOffset: sideOffsetProp,
    alignOffset: alignOffsetProp,
    arrowPadding: arrowPaddingProp,
    collisionAvoidance: collisionAvoidanceProp,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ContextMenuPositionerProps = $props();

  const ctx = useContextMenuRootContext(true);
  const store = useMenuRootContext();

  const isRootContextMenu = $derived(!store.nested && ctx !== null);
  const resolvedAnchor = $derived(
    anchorProp !== undefined
      ? anchorProp
      : isRootContextMenu
        ? (ctx?.anchor ?? undefined)
        : undefined,
  );
  const resolvedPositionMethod = $derived(
    ctx !== null ? 'fixed' : (positionMethodProp ?? 'absolute'),
  );
  const resolvedSide = $derived(sideProp ?? (isRootContextMenu ? 'bottom' : undefined));
  const resolvedAlign = $derived(alignProp ?? (isRootContextMenu ? 'start' : undefined));
  const resolvedSideOffset = $derived(
    sideOffsetProp !== undefined
      ? sideOffsetProp
      : isRootContextMenu && sideProp === undefined && alignProp !== 'center'
        ? -5
        : 0,
  );
  const resolvedAlignOffset = $derived(
    alignOffsetProp !== undefined
      ? alignOffsetProp
      : isRootContextMenu && sideProp === undefined && alignProp !== 'center'
        ? 2
        : 0,
  );
  const resolvedArrowPadding = $derived(
    arrowPaddingProp !== undefined ? arrowPaddingProp : isRootContextMenu ? 0 : 5,
  );
  const resolvedCollisionAvoidance = $derived(
    collisionAvoidanceProp !== undefined
      ? collisionAvoidanceProp
      : isRootContextMenu
        ? ({ side: 'shift', align: 'shift', fallbackAxisSide: 'none' } as const)
        : undefined,
  );
</script>

<MenuPositioner
  anchor={resolvedAnchor}
  positionMethod={resolvedPositionMethod}
  side={resolvedSide}
  align={resolvedAlign}
  sideOffset={resolvedSideOffset}
  alignOffset={resolvedAlignOffset}
  arrowPadding={resolvedArrowPadding}
  collisionAvoidance={resolvedCollisionAvoidance}
  bind:ref
  {...restProps}
>
  {@render children?.()}
</MenuPositioner>
