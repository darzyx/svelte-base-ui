<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import {
    setComboboxChipsContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import { handleInputPress } from '../utils/handleInputPress.js';
  import type { ComboboxChipsProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxChipsProps = $props();

  const store = useComboboxRootContext();

  const chipSet = new Set<HTMLElement>();
  let orderedChips = $state.raw<HTMLElement[]>([]);

  function syncChips(): void {
    orderedChips = Array.from(chipSet).sort((a, b) => {
      if (a === b) return 0;
      const pos = a.compareDocumentPosition(b);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  setComboboxChipsContext({
    registerChip(el: HTMLElement) {
      untrack(() => {
        chipSet.add(el);
        syncChips();
      });
      return () => {
        untrack(() => {
          chipSet.delete(el);
          syncChips();
        });
      };
    },
    getChipIndex(el: HTMLElement | null) {
      if (!el) return -1;
      return orderedChips.indexOf(el);
    },
    getChips() {
      return orderedChips;
    },
  });

  function onmousedown(event: BaseUIEvent<MouseEvent>): void {
    if (!store.inputElement && !store.disabled && store.openOnInputClick) {
      store.pendingFocusInputOnOpen = true;
    }
    handleInputPress(event, store, store.disabled);
  }

  const chipsAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setChipsElement(node);
    });
    return () => {
      untrack(() => {
        if (store.chipsElement === node) {
          store.setChipsElement(null);
        }
      });
    };
  };

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      role: orderedChips.length > 0 ? 'toolbar' : undefined,
      onmousedown,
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
  attachment={chipsAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
