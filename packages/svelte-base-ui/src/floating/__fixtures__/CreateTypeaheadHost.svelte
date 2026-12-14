<script lang="ts">
  import { mergeProps } from '../../merge-props/index.js';
  import { FloatingRootStore, createTypeahead } from '../index.js';

  interface Props {
    mode?: 'basic' | 'nested-input' | 'elements-ref';
    list?: Array<string>;
    open?: boolean;
    hiddenIndices?: Array<number>;
    onMatch?: (index: number, event: KeyboardEvent) => void;
    onTyping?: (isTyping: boolean) => void;
  }

  let {
    mode = 'basic',
    list = ['one', 'two', 'three'],
    open = true,
    hiddenIndices = [],
    onMatch,
    onTyping,
  }: Props = $props();

  let activeIndex = $state<number | null>(null);
  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);
  let innerInput = $state.raw<HTMLInputElement | null>(null);
  let elements: Array<HTMLElement | null> = [];

  const rootStore = new FloatingRootStore({
    open: () => open,
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const typeahead = createTypeahead(rootStore, {
    listRef: () => list,
    elementsRef: () => (mode === 'elements-ref' ? elements : []),
    activeIndex: () => activeIndex,
    onMatch: (index, event) => {
      activeIndex = index;
      onMatch?.(index, event);
    },
    onTyping: (isTyping) => onTyping?.(isTyping),
  });

  const referenceProps = $derived(typeahead().reference ?? {});
  const floatingProps = $derived(typeahead().floating ?? {});

  function registerOption(index: number) {
    return (node: HTMLElement) => {
      elements[index] = node;
      return () => {
        if (elements[index] === node) {
          elements[index] = null;
        }
      };
    };
  }
</script>

{#if mode === 'basic'}
  <input role="combobox" bind:this={refEl} {...referenceProps} />
  <div role="listbox" bind:this={floatingEl} {...floatingProps}></div>
{:else if mode === 'nested-input'}
  <div
    role="combobox"
    bind:this={refEl}
    {...mergeProps(referenceProps, {
      onclick: () => innerInput?.focus(),
    })}
  >
    <input bind:this={innerInput} readonly />
  </div>
  {#if open}
    <div role="listbox" bind:this={floatingEl} {...floatingProps}>
      {#each list as value, i (value)}
        <div
          role="option"
          tabindex={i === activeIndex ? 0 : -1}
          aria-selected={i === activeIndex}
        >
          {value}
        </div>
      {/each}
    </div>
  {/if}
{:else}
  <input role="combobox" bind:this={refEl} {...referenceProps} />
  {#if open}
    <div role="listbox" bind:this={floatingEl} {...floatingProps}>
      {#each list as value, index (value)}
        <div
          role="option"
          aria-selected={activeIndex === index}
          style={hiddenIndices.includes(index) ? 'display: none;' : undefined}
          {@attach registerOption(index)}
        >
          {value}
        </div>
      {/each}
    </div>
  {/if}
{/if}
