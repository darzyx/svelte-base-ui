<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import {
    FOCUSABLE_ATTRIBUTE,
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    createClick,
    createDismiss,
    createFloating,
    createListNavigation,
  } from '../../index.js';
  import { gridNavigationWithColumns } from './gridNavigationWithColumns.js';

  const grid = gridNavigationWithColumns(3);

  const emojis = [
    { name: 'apple', emoji: '🍎' },
    { name: 'orange', emoji: '🍊' },
    { name: 'watermelon', emoji: '🍉' },
    { name: 'strawberry', emoji: '🍓' },
    { name: 'pear', emoji: '🍐' },
    { name: 'banana', emoji: '🍌' },
    { name: 'pineapple', emoji: '🍍' },
    { name: 'cherry', emoji: '🍒' },
    { name: 'peach', emoji: '🍑' },
  ];

  const baseId = $props.id();

  let open = $state(false);
  let search = $state('');
  let selectedEmoji = $state<string | null>(null);
  let activeIndex = $state<number | null>(null);
  const list: Array<HTMLElement | null> = [];

  const filteredEmojis = $derived(
    emojis.filter(({ name }) => name.toLocaleLowerCase().includes(search.toLocaleLowerCase())),
  );

  $effect.pre(() => {
    list.length = filteredEmojis.length;
  });

  const rootStore = new FloatingRootStore({
    open: () => open,
    floatingId: () => `${baseId}-floating`,
    onOpenChange(nextOpen, details) {
      if (!details.isCanceled) {
        open = nextOpen;
      }
    },
  });

  createFloating({
    rootContext: rootStore,
    placement: () => 'bottom-start',
  });

  const click = createClick(rootStore);
  const dismiss = createDismiss(rootStore);

  const listNavigation = createListNavigation(rootStore, {
    listRef: () => list,
    activeIndex: () => activeIndex,
    onNavigate(index) {
      if (open) {
        activeIndex = index;
      }
    },
    orientation: () => 'horizontal',
    loopFocus: () => true,
    focusItemOnOpen: () => false,
    virtual: () => true,
    allowEscape: () => true,
    grid: () => grid,
  });

  $effect(() => {
    if (!open) {
      search = '';
      activeIndex = null;
    }
  });

  const refAttachment = (node: HTMLElement) => {
    rootStore.setReferenceElement(node);
    return () => {
      if (rootStore.domReferenceElement === node) {
        rootStore.setReferenceElement(null);
      }
    };
  };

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
      list[index] = node;
      return () => {
        if (list[index] === node) {
          list[index] = null;
        }
      };
    };
  }

  function handleEmojiClick(): void {
    if (activeIndex !== null && filteredEmojis[activeIndex]) {
      selectedEmoji = filteredEmojis[activeIndex].emoji;
      open = false;
    }
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      handleEmojiClick();
    }
  }

  function handleInput(event: Event): void {
    activeIndex = null;
    search = (event.currentTarget as HTMLInputElement).value;
  }

  const triggerProps = $derived(
    mergePropsN([
      {
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? rootStore.floatingId : undefined,
      },
      click().reference,
      dismiss().reference,
    ]),
  );

  const floatingProps = $derived(
    mergePropsN([
      {
        id: rootStore.floatingId,
        role: 'menu',
        tabindex: -1,
        [FOCUSABLE_ATTRIBUTE]: '',
      },
      click().floating,
      dismiss().floating,
      listNavigation().floating,
    ]),
  );

  const inputProps = $derived(
    mergePropsN([
      listNavigation().reference,
      {
        oninput: handleInput,
        onkeydown: handleKeyDown,
      },
    ]),
  );

  const itemProps = $derived(
    mergePropsN([
      listNavigation().item,
      {
        onclick: handleEmojiClick,
      },
    ]),
  );
</script>

<button
  type="button"
  aria-label="Choose emoji"
  data-open={open ? '' : undefined}
  {@attach refAttachment}
  {...triggerProps}
>
  ☻
</button>

<FloatingPortal>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div {@attach floatAttachment} {...floatingProps}>
        <span>Emoji Picker</span>
        <input placeholder="Search emoji" value={search} {...inputProps} />
        {#if filteredEmojis.length === 0}
          <p role="region" aria-atomic="true" aria-live="assertive">No results.</p>
        {:else}
          <div role="listbox">
            {#each filteredEmojis as { name, emoji }, index (name)}
              <button
                type="button"
                id={`${baseId}-opt-${name}`}
                role="option"
                aria-selected={selectedEmoji === emoji}
                disabled={name === 'orange'}
                aria-label={name}
                tabindex={-1}
                data-active={activeIndex === index ? '' : undefined}
                {@attach registerItem(index)}
                {...itemProps}
              >
                {emoji}
              </button>
            {/each}
          </div>
        {/if}
        <span
          data-testid="emoji-picker-active-index"
          data-active-index={activeIndex ?? ''}
          style="display: none;"
        ></span>
      </div>
    </FloatingFocusManager>
  {/if}
</FloatingPortal>
