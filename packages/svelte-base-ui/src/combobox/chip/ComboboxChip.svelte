<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setComboboxChipContext,
    useComboboxChipsContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import { getChipNavigationKeys, getIndexAfterChipRemoval } from '../utils/parts.js';
  import type { ComboboxChipProps, ComboboxChipState } from '../types.js';

  let {
    value,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxChipProps = $props();

  const store = useComboboxRootContext();
  const chipsCtx = useComboboxChipsContext(true);
  const direction = useDirection();

  let chipElement = $state.raw<HTMLElement | null>(null);
  const index = $derived(chipsCtx ? chipsCtx.getChipIndex(chipElement) : -1);

  const chipAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      chipElement = node;
    });
    const unregister = chipsCtx?.registerChip(node);
    return () => {
      unregister?.();
      untrack(() => {
        if (chipElement === node) {
          chipElement = null;
        }
      });
    };
  };

  function removeSelf(
    event?: Event,
    reason: typeof REASONS.chipRemovePress | typeof REASONS.none = REASONS.chipRemovePress,
  ) {
    if (value !== undefined) {
      return store.removeChipValue(value, event, reason);
    }
    if (index >= 0) {
      return store.removeChipAtIndex(index, event, reason);
    }
    return null;
  }

  function onfocus(event: FocusEvent): void {
    if (store.open && !store.inline) {
      store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
    }
  }

  function onmousedown(event: MouseEvent): void {
    if (store.disabled) {
      event.preventDefault();
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (store.disabled || store.readOnly) {
      return;
    }

    const chips = chipsCtx?.getChips() ?? [];
    const [prevKey, nextKey] = getChipNavigationKeys(direction.current);

    let nextIndex: number | undefined;

    if (event.key === prevKey) {
      event.preventDefault();
      nextIndex = index > 0 ? index - 1 : undefined;
    } else if (event.key === nextKey) {
      event.preventDefault();
      nextIndex = index >= 0 && index < chips.length - 1 ? index + 1 : undefined;
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      event.stopPropagation();
      const chipCount = chips.length;
      nextIndex = getIndexAfterChipRemoval(index, chipCount);
      flushSync(() => {
        removeSelf(event, REASONS.none);
      });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      nextIndex = undefined;
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      flushSync(() => {
        store.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
      });
      nextIndex = undefined;
    } else if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      nextIndex = undefined;
    } else {
      return;
    }

    if (nextIndex === undefined) {
      store.inputElement?.focus();
    } else {
      const updatedChips = chipsCtx?.getChips() ?? [];
      updatedChips[nextIndex]?.focus();
    }
  }

  setComboboxChipContext({
    get value() {
      return value;
    },
    get index() {
      return index;
    },
    remove(event?: Event) {
      return removeSelf(event, REASONS.chipRemovePress);
    },
  });

  const componentState = $derived<ComboboxChipState>({
    disabled: store.disabled,
  });

  const renderProps = $derived([
    {
      tabindex: store.disabled ? undefined : -1,
      'aria-disabled': store.disabled ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      onfocus,
      onmousedown,
      onkeydown,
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
  attachment={chipAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
