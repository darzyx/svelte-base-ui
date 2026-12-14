<script lang="ts">
  import {
    CompositeList,
    type CompositeListRefObject,
    type CompositeMetadata,
  } from '../index.js';
  import ListItem from './ListItem.svelte';

  export interface BasicItemSpec {
    key: string;
    label?: string | undefined;
    index?: number | undefined;
    guess?: boolean | undefined;
    passLabel?: boolean | undefined;
    onInitialIndex?: ((initialIndex: number) => void) | undefined;
    onIndexEffect?: ((index: number) => void) | undefined;
    onAttachCall?: ((node: HTMLElement | null) => void) | undefined;
  }

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    labelsRef?: CompositeListRefObject<Array<string | null>> | undefined;
    onMapChange?: ((map: Map<Element, CompositeMetadata<any>>) => void) | undefined;
    items: BasicItemSpec[];
    containerTestId?: string | undefined;
    extraItem?: BasicItemSpec | undefined;
    showExtra?: boolean | undefined;
    withRemovableBadge?: boolean | undefined;
  }

  let {
    elementsRef,
    labelsRef,
    onMapChange,
    items,
    containerTestId,
    extraItem,
    showExtra = false,
    withRemovableBadge = false,
  }: Props = $props();

  let badgeEl: HTMLSpanElement | null = null;
</script>

<CompositeList {elementsRef} {labelsRef} {onMapChange}>
  {#if withRemovableBadge}
    <button
      type="button"
      onclick={() => {
        badgeEl?.remove();
      }}
    >
      Remove badge
    </button>
  {/if}

  {#if containerTestId}
    <div data-testid={containerTestId}>
      {#each items as item, idx (item.key)}
        <ListItem
          label={item.label}
          index={item.index}
          guess={item.guess}
          passLabel={item.passLabel}
          onInitialIndex={item.onInitialIndex}
          onIndexEffect={item.onIndexEffect}
          onAttachCall={item.onAttachCall}
        />
        {#if withRemovableBadge && idx === 0}
          <span
            data-testid="badge"
            {@attach (node) => {
              badgeEl = node;
              return () => {
                badgeEl = null;
              };
            }}
          ></span>
        {/if}
      {/each}
    </div>
  {:else}
    {#each items as item (item.key)}
      <ListItem
        label={item.label}
        index={item.index}
        guess={item.guess}
        passLabel={item.passLabel}
        onInitialIndex={item.onInitialIndex}
        onIndexEffect={item.onIndexEffect}
        onAttachCall={item.onAttachCall}
      />
    {/each}
  {/if}

  {#if showExtra && extraItem}
    <ListItem
      label={extraItem.label}
      index={extraItem.index}
      guess={extraItem.guess}
      passLabel={extraItem.passLabel}
    />
  {/if}
</CompositeList>
