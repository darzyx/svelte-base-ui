<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxValueProps } from '../types.js';

  let { placeholder, children }: ComboboxValueProps = $props();
  const store = useComboboxRootContext();

  type DisplaySegment = { kind: 'text'; text: string } | { kind: 'snippet'; snippet: Snippet };

  function resolveSingleSegment(val: any): DisplaySegment {
    if (
      !store.itemCollection &&
      val != null &&
      typeof val === 'object' &&
      'label' in val &&
      typeof val.label === 'function'
    ) {
      return { kind: 'snippet', snippet: val.label as Snippet };
    }
    return { kind: 'text', text: store.getItemLabel(val) };
  }

  const resolvedDisplay = $derived.by(() => {
    void store.rawItems;
    void store.rawFilteredItems;
    void store.locale;
    const val = store.value;
    if (store.multiple) {
      if (!Array.isArray(val) || val.length === 0) {
        return { isEmpty: true, segments: [] as DisplaySegment[] };
      }
      return {
        isEmpty: false,
        segments: val.map((v) => resolveSingleSegment(v)),
      };
    }
    if (val === null || val === undefined) {
      const nullLabel = store.getNullItemLabel();
      if (nullLabel !== undefined && nullLabel !== null) {
        if (typeof nullLabel === 'function') {
          return {
            isEmpty: false,
            segments: [{ kind: 'snippet' as const, snippet: nullLabel as Snippet }],
          };
        }
        return {
          isEmpty: false,
          segments: [{ kind: 'text' as const, text: String(nullLabel) }],
        };
      }
      return { isEmpty: true, segments: [] as DisplaySegment[] };
    }
    return { isEmpty: false, segments: [resolveSingleSegment(val)] };
  });

  const VALUE_SEPARATOR = ', ';
</script>

{#if children}
  {@render (children as any)(store.value)}
{:else if !resolvedDisplay.isEmpty}
  {#each resolvedDisplay.segments as segment, index (index)}
    {#if index > 0}{VALUE_SEPARATOR}{/if}{#if segment.kind === 'snippet'}{@render segment.snippet()}{:else}{segment.text}{/if}
  {/each}
{:else if typeof placeholder === 'function'}
  {@render placeholder()}
{:else if placeholder !== undefined}
  {placeholder}
{/if}
