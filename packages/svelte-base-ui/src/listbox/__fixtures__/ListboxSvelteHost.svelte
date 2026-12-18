<script lang="ts">
  import { ListboxPreview as Listbox } from '../index.js';
  import type { ListboxRootChangeEventDetails } from '../types.js';

  interface ObjItem {
    id: number;
    label: string;
  }

  let {
    mode = 'bindSingle',
    cancelChange = false,
    onValueChange = undefined,
    onBindUpdate = undefined,
  }: {
    mode?: 'bindSingle' | 'bindMultiple' | 'proxyObjectSingle' | 'proxyObjectMultiple';
    cancelChange?: boolean;
    onValueChange?: (value: any, details: ListboxRootChangeEventDetails) => void;
    onBindUpdate?: (value: any) => void;
  } = $props();

  let singleVal = $state<string | null>('a');
  let multipleVal = $state<string[]>(['a']);

  const rawItems: ObjItem[] = [
    { id: 1, label: 'Apple' },
    { id: 2, label: 'Banana' },
    { id: 3, label: 'Cherry' },
  ];

  // Svelte 5 `$state` wraps plain objects/arrays in reactive proxies, while `rawItems` are plain objects.
  let proxySingle = $state<ObjItem | null>(rawItems[0]);
  let proxyMultiple = $state<ObjItem[]>([rawItems[0]]);

  $effect(() => {
    if (mode === 'bindSingle') {
      onBindUpdate?.(singleVal);
    } else if (mode === 'bindMultiple') {
      onBindUpdate?.($state.snapshot(multipleVal));
    } else if (mode === 'proxyObjectSingle') {
      onBindUpdate?.(proxySingle ? { ...proxySingle } : null);
    } else if (mode === 'proxyObjectMultiple') {
      onBindUpdate?.(proxyMultiple.map((x) => ({ ...x })));
    }
  });
</script>

{#if mode === 'bindSingle'}
  <Listbox.Root
    bind:value={singleVal}
    onValueChange={(next, details) => {
      onValueChange?.(next, details);
      if (cancelChange) {
        details.cancel();
      }
    }}
  >
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
  <output data-testid="bound-value">{singleVal ?? 'null'}</output>
{:else if mode === 'bindMultiple'}
  <Listbox.Root
    multiple
    bind:value={multipleVal}
    onValueChange={(next, details) => {
      onValueChange?.(next, details);
      if (cancelChange) {
        details.cancel();
      }
    }}
  >
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
  <output data-testid="bound-value">{multipleVal.join(',')}</output>
{:else if mode === 'proxyObjectSingle'}
  <Listbox.Root bind:value={proxySingle} {onValueChange}>
    <Listbox.List>
      {#each rawItems as item (item.id)}
        <Listbox.Item value={item}>{item.label}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
  <output data-testid="bound-value">{proxySingle?.label ?? 'null'}</output>
{:else if mode === 'proxyObjectMultiple'}
  <Listbox.Root multiple bind:value={proxyMultiple} {onValueChange}>
    <Listbox.List>
      {#each rawItems as item (item.id)}
        <Listbox.Item value={item}>{item.label}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
  <output data-testid="bound-value">{proxyMultiple.map((x) => x.label).join(',')}</output>
{/if}
