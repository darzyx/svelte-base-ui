<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { MenuPopupState } from '../types.js';

  type PopupState = Pick<MenuPopupState, 'open' | 'transitionStatus'>;

  let {
    popupProps,
    state: popupState,
    onState,
    children,
  }: {
    popupProps: Record<string, any>;
    state: PopupState;
    onState: (state: PopupState) => void;
    children?: Snippet;
  } = $props();

  const enter = $derived(popupState.open && popupState.transitionStatus !== 'starting');

  $effect.pre(() => {
    onState({ open: popupState.open, transitionStatus: popupState.transitionStatus });
  });
</script>

<div {...popupProps} data-enter={enter || undefined}>
  {@render children?.()}
</div>
