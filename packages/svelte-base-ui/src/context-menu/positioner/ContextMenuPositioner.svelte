<script lang="ts">
  import MenuPositioner from '../../menu/positioner/MenuPositioner.svelte';
  import { useMenuRootContext } from '../../menu/MenuContext.svelte.js';
  import { useContextMenuRootContext } from '../ContextMenuContext.svelte.js';
  import type { ContextMenuPositionerProps } from '../types.js';

  let {
    anchor: anchorProp,
    side: sideProp,
    align: alignProp,
    sideOffset: sideOffsetProp,
    alignOffset: alignOffsetProp,
    arrowPadding: arrowPaddingProp,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ContextMenuPositionerProps = $props();

  const ctx = useContextMenuRootContext(true);
  const store = useMenuRootContext();

  const isRootContextMenu = $derived(!store.nested && ctx !== null);
  const resolvedAnchor = $derived(
    anchorProp !== undefined ? anchorProp : isRootContextMenu ? (ctx?.anchor ?? undefined) : undefined,
  );
  const resolvedSide = $derived(sideProp ?? (isRootContextMenu ? 'inline-end' : undefined));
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
</script>

<MenuPositioner
  anchor={resolvedAnchor}
  side={resolvedSide}
  align={resolvedAlign}
  sideOffset={resolvedSideOffset}
  alignOffset={resolvedAlignOffset}
  arrowPadding={resolvedArrowPadding}
  bind:ref
  {...restProps}
>
  {@render children?.()}
</MenuPositioner>
