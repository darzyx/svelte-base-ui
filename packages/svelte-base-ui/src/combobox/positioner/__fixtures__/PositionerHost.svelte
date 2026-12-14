<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'rerender-scroll-lock',
    onAnchorWidth,
    onInputEl,
  }: {
    mode?: 'rerender-scroll-lock' | 'capped-height' | 'anchor-input' | 'anchor-input-group';
    onAnchorWidth?: (width: number) => void;
    onInputEl?: (el: HTMLElement | null) => void;
  } = $props();

  let tick = $state(0);
  $effect(() => {
    if (mode === 'rerender-scroll-lock' && tick === 0) {
      tick = 1;
    }
  });

  const manyItems = Array.from({ length: 40 }, (_, index) => `item-${index}`);
  let inputRef = $state<HTMLElement | null>(null);
  $effect(() => {
    if (inputRef) onInputEl?.(inputRef);
  });
</script>

{#if mode === 'rerender-scroll-lock'}
  <div data-tick={tick}>
    <Combobox.Root multiple value={[]}>
      <Combobox.Input />
      <Combobox.Portal>
        <Combobox.Positioner />
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else if mode === 'capped-height'}
  <div style="position: fixed; bottom: 120px; left: 100px;">
    <Combobox.Root open items={manyItems}>
      <Combobox.Input />
      <Combobox.Portal>
        <Combobox.Positioner data-testid="positioner" side="bottom" sideOffset={0}>
          <Combobox.Popup>
            <Combobox.List
              style="max-height: min(80px, var(--available-height)); overflow-y: auto;"
            >
              {#snippet item(entry: string)}
                <Combobox.Item value={entry} style="height: 30px;">
                  {entry}
                </Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else if mode === 'anchor-input'}
  <Combobox.Root open>
    <Combobox.Input bind:ref={inputRef} style="width: 120px;" />
    <Combobox.Trigger style="width: 240px;">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner
        sideOffset={(data) => {
          onAnchorWidth?.(data.anchor.width);
          return 0;
        }}
      >
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="One">One</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'anchor-input-group'}
  <Combobox.Root open>
    <Combobox.InputGroup style="width: 240px;">
      <Combobox.Input style="width: 120px;" />
      <Combobox.Trigger>Open</Combobox.Trigger>
    </Combobox.InputGroup>
    <Combobox.Portal>
      <Combobox.Positioner
        sideOffset={(data) => {
          onAnchorWidth?.(data.anchor.width);
          return 0;
        }}
      >
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="One">One</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
