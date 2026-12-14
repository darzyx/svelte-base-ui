<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { Alignment, Side } from '@floating-ui/dom';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { contains, getTarget } from '../../utils/shadowDom.js';
  import { ownerDocument } from '../../utils/owner.js';
  import {
    setPopoverRootContext,
    usePopoverRootContext,
    type PopoverRootChangeEventDetails,
  } from './PopoverRootContext.svelte.js';

  export interface PopoverRootState {}

  export interface PopoverRootProps {
    open?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    onOpenChange?:
      | ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void)
      | undefined;
    onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    modal?: boolean | 'trap-focus' | undefined;
    children?: Snippet | undefined;
  }

  let {
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    modal = false,
    children,
  }: PopoverRootProps = $props();

  const popupId = $props.id();
  const parentPopover = usePopoverRootContext(true);

  const openState = createControllableState<boolean>({
    prop: () => open,
    onPropWrite: (next) => {
      open = next;
    },
    defaultValue: () => Boolean(defaultOpen),
  });

  const transition = createTransitionStatus(() => openState.current);

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let positionerElement = $state.raw<HTMLElement | null>(null);
  let popupElement = $state.raw<HTMLElement | null>(null);
  let arrowElement = $state.raw<HTMLElement | null>(null);
  let titleId = $state<string | undefined>(undefined);
  let descriptionId = $state<string | undefined>(undefined);

  let side = $state<Side>('bottom');
  let align = $state<Alignment | 'center'>('center');
  let anchorHidden = $state<boolean>(false);
  let arrowX = $state<number | undefined>(undefined);
  let arrowY = $state<number | undefined>(undefined);
  let arrowUncentered = $state<boolean>(false);

  let nestedOpenCount = $state(0);

  // Notify parent popover when this nested popover is open
  $effect(() => {
    if (!parentPopover || !openState.current) {
      return undefined;
    }
    return parentPopover.registerNestedOpen(true);
  });

  const runOnceAnimationsFinish = createAnimationsFinished(
    () => popupElement,
    () => openState.current,
  );

  // Unmount after close animation finishes
  $effect(() => {
    if (openState.current || !transition.mounted) {
      return undefined;
    }
    if (!popupElement) {
      transition.setMounted(false);
      return undefined;
    }
    const abortController = new AbortController();
    runOnceAnimationsFinish(() => {
      transition.setMounted(false);
    }, abortController.signal);
    return () => {
      abortController.abort();
    };
  });

  createOpenChangeComplete({
    enabled: () => Boolean(onOpenChangeComplete),
    open: () => openState.current,
    getElement: () => popupElement,
    onComplete: () => {
      onOpenChangeComplete?.(openState.current);
    },
  });

  function setOpen(nextOpen: boolean, eventDetails: PopoverRootChangeEventDetails): void {
    if (nextOpen === openState.current) {
      return;
    }
    onOpenChange?.(nextOpen, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }
    openState.set(nextOpen);
  }

  function forceUnmount(): void {
    transition.setMounted(false);
  }

  /**
   * Imperatively closes the popover (accessible via `bind:this`).
   */
  export function close(): void {
    const details = createChangeEventDetails(REASONS.imperativeAction);
    setOpen(false, details);
  }

  /**
   * Imperatively unmounts the popover popup immediately (accessible via `bind:this`).
   */
  export function unmount(): void {
    forceUnmount();
  }

  // Escape key & outside-press dismissal
  $effect(() => {
    if (!openState.current) {
      return undefined;
    }
    const doc = ownerDocument(popupElement ?? triggerElement);

    const offKeyDown = addEventListener(doc, 'keydown', (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      // If a nested child popover is open, let the innermost popover handle Escape first
      if (nestedOpenCount > 0) {
        return;
      }
      const details = createChangeEventDetails(REASONS.escapeKey, event);
      setOpen(false, details);
      if (!details.isPropagationAllowed) {
        event.stopPropagation();
      }
    });

    const offPointerDown = addEventListener(doc, 'pointerdown', (event: PointerEvent) => {
      if (nestedOpenCount > 0) {
        return;
      }
      const target = getTarget(event) as Element | null;
      if (
        contains(popupElement, target) ||
        contains(positionerElement, target) ||
        contains(triggerElement, target)
      ) {
        return;
      }
      const details = createChangeEventDetails(REASONS.outsidePress, event);
      setOpen(false, details);
    });

    return () => {
      offKeyDown();
      offPointerDown();
    };
  });

  setPopoverRootContext({
    get open() {
      return openState.current;
    },
    get mounted() {
      return transition.mounted;
    },
    get transitionStatus() {
      return transition.transitionStatus;
    },
    get modal() {
      return modal;
    },
    get popupId() {
      return popupId;
    },
    get titleId() {
      return titleId;
    },
    get descriptionId() {
      return descriptionId;
    },
    get triggerElement() {
      return triggerElement;
    },
    get positionerElement() {
      return positionerElement;
    },
    get popupElement() {
      return popupElement;
    },
    get arrowElement() {
      return arrowElement;
    },
    get side() {
      return side;
    },
    get align() {
      return align;
    },
    get anchorHidden() {
      return anchorHidden;
    },
    get arrowX() {
      return arrowX;
    },
    get arrowY() {
      return arrowY;
    },
    get arrowUncentered() {
      return arrowUncentered;
    },
    get hasNestedOpenChild() {
      return nestedOpenCount > 0;
    },
    setOpen,
    forceUnmount,
    setTriggerElement(el) {
      triggerElement = el;
    },
    setPositionerElement(el) {
      positionerElement = el;
    },
    setPopupElement(el) {
      popupElement = el;
    },
    setArrowElement(el) {
      arrowElement = el;
    },
    setTitleId(id) {
      titleId = id;
    },
    setDescriptionId(id) {
      descriptionId = id;
    },
    setPlacementState(next) {
      side = next.side;
      align = next.align;
      anchorHidden = next.anchorHidden;
      arrowX = next.arrowX;
      arrowY = next.arrowY;
      arrowUncentered = next.arrowUncentered;
    },
    registerNestedOpen(isOpen) {
      if (!isOpen) return () => {};
      untrack(() => {
        nestedOpenCount += 1;
      });
      return () => {
        untrack(() => {
          nestedOpenCount = Math.max(0, nestedOpenCount - 1);
        });
      };
    },
  });
</script>

{@render children?.()}
