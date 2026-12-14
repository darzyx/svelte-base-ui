<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    setComboboxChipContext,
    useComboboxChipsContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxChipProps } from '../types.js';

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

  function removeSelf(event?: Event, reason: typeof REASONS.chipRemovePress | typeof REASONS.none = REASONS.chipRemovePress): void {
    if (value !== undefined) {
      store.removeChipValue(value, event);
    } else if (index >= 0) {
      store.removeChipAtIndex(index, event, reason);
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    const chips = chipsCtx?.getChips() ?? [];
    const prevKey = direction.current === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const nextKey = direction.current === 'rtl' ? 'ArrowLeft' : 'ArrowRight';

    if (event.key === prevKey) {
      event.preventDefault();
      if (index > 0) {
        chips[index - 1]?.focus();
      } else {
        store.inputElement?.focus();
      }
    } else if (event.key === nextKey) {
      event.preventDefault();
      if (index >= 0 && index < chips.length - 1) {
        chips[index + 1]?.focus();
      } else {
        store.inputElement?.focus();
      }
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      event.stopPropagation();
      const targetIndex = index > 0 ? index - 1 : chips.length > 1 ? 1 : -1;
      const nextFocusTarget = targetIndex >= 0 ? chips[targetIndex] : store.inputElement;
      removeSelf(event, REASONS.none);
      nextFocusTarget?.focus();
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
      removeSelf(event, REASONS.chipRemovePress);
    },
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      tabindex: store.disabled ? undefined : -1,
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
