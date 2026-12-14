<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'basic',
    labels = 'old',
    labelId,
    overrideAriaHidden = false,
  }: {
    mode?: 'basic' | 'swap';
    labels?: 'old' | 'both' | 'new';
    labelId?: string;
    overrideAriaHidden?: boolean;
  } = $props();
</script>

{#if mode === 'swap'}
  <Combobox.Root open>
    <Combobox.Group>
      {#if labels !== 'new'}
        <Combobox.GroupLabel id="old-label">Old</Combobox.GroupLabel>
      {/if}
      {#if labels !== 'old'}
        <Combobox.GroupLabel id="new-label">New</Combobox.GroupLabel>
      {/if}
    </Combobox.Group>
  </Combobox.Root>
{:else}
  <Combobox.Root open>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Group>
            {#if overrideAriaHidden}
              <Combobox.GroupLabel aria-hidden={undefined}>Label</Combobox.GroupLabel>
            {:else}
              <Combobox.GroupLabel id={labelId}>Label</Combobox.GroupLabel>
            {/if}
          </Combobox.Group>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
