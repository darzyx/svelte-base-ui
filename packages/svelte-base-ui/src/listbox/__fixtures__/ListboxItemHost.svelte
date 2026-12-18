<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { ListboxPreview as Listbox } from '../index.js';

  let {
    mode = 'basic',
    multiple = false,
    defaultValue = undefined,
    onValueChange = undefined,
    secondValue = 'b',
    values = ['a', 'b'],
    disabled = false,
    nativeButton = false,
    withButtonType = true,
    onSave = undefined,
    rows = ['a', 'b'],
  }: {
    mode?:
      | 'basic'
      | 'portaledAction'
      | 'dynamicSecondValue'
      | 'twoValues'
      | 'dynamicValues'
      | 'rows'
      | 'disabledKeys'
      | 'portaledCheckbox'
      | 'portaledEditor'
      | 'disabledSelectAll'
      | 'nativeButton'
      | 'modifierPress'
      | 'singleModifier'
      | 'heldKey'
      | 'heldKeyWithOutside'
      | 'macOptions'
      | 'macTwoItems'
      | 'macSingleItem'
      | 'macTypeahead'
      | 'macDisabled'
      | 'macOptInActivate'
      | 'macCmdArrow';
    multiple?: boolean | 'opt-in';
    defaultValue?: any;
    onValueChange?: (value: any, details: any) => void;
    secondValue?: string;
    values?: string[];
    disabled?: boolean;
    nativeButton?: boolean;
    withButtonType?: boolean;
    onSave?: () => void;
    rows?: string[];
  } = $props();

  const portalToBody: Attachment<HTMLElement> = (node) => {
    document.body.appendChild(node);
    return () => {
      node.remove();
    };
  };
</script>

{#if mode === 'basic'}
  <Listbox.Root defaultValue="a">
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'portaledAction'}
  <Listbox.Root multiple defaultValue={['a']} {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">
        <span>Apple</span>
        <button {@attach portalToBody} type="button" onclick={onSave}>Save</button>
      </Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'dynamicSecondValue'}
  <Listbox.Root {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value={secondValue}>b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'twoValues'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="a">one</Listbox.Item>
      <Listbox.Item value={secondValue}>two</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'dynamicValues'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value={values[0]}>one</Listbox.Item>
      <Listbox.Item value={values[1]}>two</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'rows'}
  <Listbox.Root>
    <Listbox.List>
      {#each rows as row, index (index)}
        <Listbox.Item value={row}>{row}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'disabledKeys'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="a" disabled>Apple</Listbox.Item>
      <Listbox.Item value="b">Banana</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'portaledCheckbox'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="a" disabled>
        Apple
        <input {@attach portalToBody} type="checkbox" aria-label="Save a copy" />
      </Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'portaledEditor'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="a" {disabled}>
        Apple
        <input {@attach portalToBody} aria-label="Rename" />
      </Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'disabledSelectAll'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b" {disabled}>b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'nativeButton'}
  <Listbox.Root {multiple} {onValueChange}>
    <Listbox.List>
      {#if nativeButton}
        <Listbox.Item value="a" nativeButton>
          {#snippet render(props)}
            {#if withButtonType}
              <button {...props} type="button">a</button>
            {:else}
              <button {...props}>a</button>
            {/if}
          {/snippet}
        </Listbox.Item>
      {:else}
        <Listbox.Item value="a" nativeButton={false}>a</Listbox.Item>
      {/if}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'modifierPress'}
  <Listbox.Root multiple>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b" {disabled}>b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'singleModifier'}
  <Listbox.Root>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'heldKey'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'heldKeyWithOutside'}
  <div>
    <Listbox.Root multiple {onValueChange}>
      <Listbox.List>
        <Listbox.Item value="a">a</Listbox.Item>
      </Listbox.List>
    </Listbox.Root>
    <button type="button">outside</button>
  </div>
{:else if mode === 'macOptions'}
  <Listbox.Root {multiple} {defaultValue} {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macTwoItems'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macSingleItem'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macTypeahead'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="apple">Apple</Listbox.Item>
      <Listbox.Item value="banana">Banana</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macDisabled'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a" disabled>a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
      <Listbox.Item value="d">d</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macOptInActivate'}
  <Listbox.Root multiple="opt-in" activateOnFocus defaultValue={['a']} {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
      <Listbox.Item value="c">c</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'macCmdArrow'}
  <Listbox.Root multiple="opt-in" defaultValue={['a']} {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">a</Listbox.Item>
      <Listbox.Item value="b">b</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{/if}
