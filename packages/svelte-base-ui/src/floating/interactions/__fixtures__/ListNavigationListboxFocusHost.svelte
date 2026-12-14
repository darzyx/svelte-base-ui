<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingRootStore,
    createListNavigation,
    createTypeahead,
  } from '../../index.js';

  const options = ['Apple', 'Blueberry', 'Watermelon', 'Banana'];
  const baseId = $props.id();

  let activeIndex = $state<number | null>(1);
  let selectedIndex = $state<number | null>(null);
  const elements: Array<HTMLElement | null> = [];
  const labels: Array<string | null> = [...options];

  const rootStore = new FloatingRootStore({
    open: () => true,
    floatingId: () => `${baseId}-listbox`,
  });

  const listNav = createListNavigation(rootStore, {
    listRef: () => elements,
    activeIndex: () => activeIndex,
    selectedIndex: () => selectedIndex,
    onNavigate(index) {
      activeIndex = index;
    },
    focusItemOnHover: () => false,
  });

  const typeahead = createTypeahead(rootStore, {
    listRef: () => labels,
    activeIndex: () => activeIndex,
    selectedIndex: () => selectedIndex,
    onMatch(index) {
      activeIndex = index;
    },
  });

  const floatAttachment = (node: HTMLElement) => {
    rootStore.setFloatingElement(node);
    return () => {
      if (rootStore.floatingElement === node) {
        rootStore.setFloatingElement(null);
      }
    };
  };

  function registerItem(index: number) {
    return (node: HTMLElement) => {
      elements[index] = node;
      return () => {
        if (elements[index] === node) {
          elements[index] = null;
        }
      };
    };
  }

  const floatingProps = $derived(
    mergePropsN([
      { tabindex: -1, [FOCUSABLE_ATTRIBUTE]: '' },
      listNav().floating,
      typeahead().floating,
    ]),
  );

  const itemProps = $derived(mergePropsN([listNav().item, typeahead().item]));
</script>

<button type="button" data-testid="reference" onclick={() => (selectedIndex = 1)}>Select</button>
<div id={rootStore.floatingId} role="listbox" {@attach floatAttachment} {...floatingProps}>
  {#each options as label, index (label)}
    {@const isActive = activeIndex === index}
    {@const isSelected = selectedIndex === index}
    {@const isFocusable =
      activeIndex !== null ? isActive : selectedIndex !== null ? isSelected : index === 0}
    <button
      type="button"
      role="option"
      aria-selected={isActive && isSelected}
      tabindex={isFocusable ? 0 : -1}
      {@attach registerItem(index)}
      {...mergePropsN([
        itemProps,
        {
          onclick() {
            selectedIndex = index;
          },
        },
      ])}
    >
      {label}
    </button>
  {/each}
</div>
