<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { mergeProps } from '../../merge-props/index.js';
  import { ListboxPreview as Listbox } from '../index.js';

  let {
    mode = 'basic',
    multiple = false,
    disabled = false,
    orientation = undefined,
    defaultValue = undefined,
    names = ['a', 'b', 'c'],
    onListKeyDown = undefined,
    useRenderKeyDown = false,
  }: {
    mode?:
      | 'basic'
      | 'aria'
      | 'inputInside'
      | 'portaledInput'
      | 'focusOnMount'
      | 'dynamicNames'
      | 'dynamicNamesWithOutside'
      | 'customKeyDown';
    multiple?: boolean | 'opt-in';
    disabled?: boolean;
    orientation?: 'vertical' | 'horizontal';
    defaultValue?: any;
    names?: string[];
    onListKeyDown?: (event: KeyboardEvent) => void;
    useRenderKeyDown?: boolean;
  } = $props();

  const portalToBody: Attachment<HTMLElement> = (node) => {
    document.body.appendChild(node);
    return () => {
      node.remove();
    };
  };

  let listEl = $state<HTMLDivElement | null>(null);
  $effect.pre(() => {
    if (mode === 'focusOnMount' && listEl) {
      listEl.focus();
    }
  });
</script>

{#if mode === 'aria'}
  <Listbox.Root {multiple} {disabled} {orientation}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'inputInside'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="apple">Apple</Listbox.Item>
      <Listbox.Item value="banana">Banana</Listbox.Item>
      <input aria-label="Rename" />
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'portaledInput'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="apple">Apple</Listbox.Item>
      <Listbox.Item value="banana">Banana</Listbox.Item>
      <input {@attach portalToBody} aria-label="Rename" />
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'focusOnMount'}
  <Listbox.Root {defaultValue}>
    <Listbox.List bind:ref={listEl}>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'dynamicNames'}
  <Listbox.Root defaultValue="b">
    <Listbox.List>
      {#each names as name (name)}
        <Listbox.Item value={name}>{name}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'dynamicNamesWithOutside'}
  <button type="button">Outside</button>
  <Listbox.Root>
    <Listbox.List>
      {#each names as name (name)}
        <Listbox.Item value={name}>{name}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'customKeyDown'}
  <Listbox.Root multiple="opt-in">
    {#if useRenderKeyDown}
      <Listbox.List>
        {#snippet render(props)}
          <div {...mergeProps(props, { onkeydown: onListKeyDown })}>
            <Listbox.Item value="a">a</Listbox.Item>
            <Listbox.Item value="b">b</Listbox.Item>
          </div>
        {/snippet}
      </Listbox.List>
    {:else}
      <Listbox.List onkeydown={onListKeyDown}>
        <Listbox.Item value="a">a</Listbox.Item>
        <Listbox.Item value="b">b</Listbox.Item>
      </Listbox.List>
    {/if}
  </Listbox.Root>
{:else}
  <Listbox.Root {defaultValue}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{/if}
