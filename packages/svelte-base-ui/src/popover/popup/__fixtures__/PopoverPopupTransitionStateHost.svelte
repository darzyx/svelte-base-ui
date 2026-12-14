<script lang="ts">
  import { Popover } from '../../index.js';
  import type { PopoverPopupState } from '../../types.js';

  type PopupState = Pick<PopoverPopupState, 'open' | 'transitionStatus'>;

  let {
    onState,
    onOpenChangeComplete,
  }: {
    onState: (state: PopupState) => void;
    onOpenChangeComplete: (open: boolean) => void;
  } = $props();

  let lastOpen: boolean | undefined;
  let lastStatus: PopupState['transitionStatus'] | symbol = Symbol('init');

  function track(state: PopoverPopupState) {
    if (lastOpen !== state.open || lastStatus !== state.transitionStatus) {
      lastOpen = state.open;
      lastStatus = state.transitionStatus;
      onState({ open: state.open, transitionStatus: state.transitionStatus });
    }
    return state.open && state.transitionStatus !== 'starting' ? '' : undefined;
  }
</script>

<Popover.Root {onOpenChangeComplete}>
  <Popover.Trigger>Toggle</Popover.Trigger>
  <Popover.Portal keepMounted>
    <Popover.Positioner>
      <Popover.Popup class="transition-state-popup">
        {#snippet render(props, state)}
          <div {...props} data-enter={track(state)}>
            Content
          </div>
        {/snippet}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
