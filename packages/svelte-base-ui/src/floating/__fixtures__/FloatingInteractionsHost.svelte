<script lang="ts">
  import { FloatingRootStore } from '../FloatingRootStore.svelte.js';
  import FloatingPortal from '../FloatingPortal.svelte';
  import { createClick } from '../interactions/createClick.svelte.js';
  import { createDismiss } from '../interactions/createDismiss.svelte.js';
  import { createTypeahead } from '../interactions/createTypeahead.svelte.js';
  import { mergePropsN } from '../../merge-props/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  let {
    mode = 'click',
    defaultOpen = false,
    toggle = true,
    clickEvent = 'click',
    keyboardHandlers = true,
    escapeKey = true,
    outsidePress = true,
    typeaheadItems = ['Apple', 'Apricot', 'Banana', null, 'Blueberry'],
    onOpenChange,
    onMatch,
    onTypingChange,
  }: {
    mode?: 'click' | 'dismiss' | 'typeahead' | 'delay-group';
    defaultOpen?: boolean;
    toggle?: boolean;
    clickEvent?: 'click' | 'mousedown';
    keyboardHandlers?: boolean;
    escapeKey?: boolean;
    outsidePress?: boolean | ((event: MouseEvent) => boolean);
    typeaheadItems?: Array<string | null>;
    onOpenChange?: (open: boolean, details: any) => void;
    onMatch?: (index: number) => void;
    onTypingChange?: (typing: boolean) => void;
  } = $props();

  let open = $state((() => defaultOpen)());
  let activeIndex = $state<number | null>(null);

  const store = new FloatingRootStore({
    open: () => open,
    onOpenChange(nextOpen, details) {
      onOpenChange?.(nextOpen, details);
      if (!details.isCanceled) {
        open = nextOpen;
      }
    },
    floatingId: () => 'float-int-test',
  });

  const click = createClick(store, {
    enabled: () => mode === 'click',
    toggle: () => toggle,
    event: () => clickEvent,
    keyboardHandlers: () => keyboardHandlers,
  });

  const dismiss = createDismiss(store, {
    enabled: () => mode === 'dismiss',
    escapeKey: () => escapeKey,
    outsidePress: () => outsidePress,
  });

  const typeahead = createTypeahead(store, {
    enabled: () => mode === 'typeahead',
    listRef: () => typeaheadItems,
    activeIndex: () => activeIndex,
    onMatch(index) {
      activeIndex = index;
      onMatch?.(index);
    },
    onTypingChange(typing) {
      onTypingChange?.(typing);
    },
  });

  const refAttachment = (node: HTMLElement) => {
    store.setDomReferenceElement(node);
    return () => {
      if (store.domReferenceElement === node) store.setDomReferenceElement(null);
    };
  };

  const floatAttachment = (node: HTMLElement) => {
    store.setFloatingElement(node);
    return () => {
      if (store.floatingElement === node) store.setFloatingElement(null);
    };
  };

  const refProps = $derived(
    mergePropsN([click().reference, dismiss().reference, typeahead().reference]),
  );
  const floatProps = $derived(
    mergePropsN([click().floating, dismiss().floating, typeahead().floating]),
  );
</script>

{#if mode === 'delay-group'}
  <Tooltip.Provider delay={300} closeDelay={200}>
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="t1">One</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="p1">Tip 1</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="t2">Two</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="p2">Tip 2</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else}
  <button type="button" data-testid="outside">Outside</button>
  <button type="button" data-testid="trigger" {@attach refAttachment} {...refProps}>
    Trigger
  </button>
  {#if open}
    <FloatingPortal>
      <div data-testid="floating" tabindex="-1" {@attach floatAttachment} {...floatProps}>
        Floating Content
      </div>
    </FloatingPortal>
  {/if}
{/if}
