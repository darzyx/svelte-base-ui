<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Popover } from '../../../popover/index.js';
  import { FloatingPortal } from '../../../floating/index.js';
  import RootIndexProbes from './RootIndexProbes.svelte';

  let {
    mode = 'ime',
    items,
    defaultOpen = false,
    open: openProp,
    defaultValue,
    modal: _modal = false,
    onOpenChange,
    onOpenChangeComplete,
    onValueChange,
    deferOpenUpdate = false,
    reopenOnCompleteOnce = false,
    getOptOut,
    onReady,
  }: Record<string, any> = $props();

  let internalOpen = $state(false);
  let reopenPending = true;
  let rootInstance = $state<any>(null);

  $effect.pre(() => {
    internalOpen = openProp ?? defaultOpen;
  });

  $effect(() => {
    if (rootInstance && onReady) {
      onReady(rootInstance);
    }
  });

  function handleLifecycleOpenChange(nextOpen: boolean, details: any): void {
    onOpenChange?.(nextOpen, details);
    if (!details.isCanceled) {
      if (deferOpenUpdate) {
        Promise.resolve().then(() => {
          internalOpen = nextOpen;
        });
      } else if (openProp === undefined) {
        internalOpen = nextOpen;
      }
    }
  }

  function handleReopenBatchOpenChange(nextOpen: boolean, details: any): void {
    if (!nextOpen && getOptOut?.()) {
      details.preventUnmountOnClose();
    }
    internalOpen = nextOpen;
  }

  function handleReopenBatchComplete(nextOpen: boolean): void {
    onOpenChangeComplete?.(nextOpen);
    if (!nextOpen && reopenOnCompleteOnce && reopenPending) {
      reopenPending = false;
      internalOpen = true;
    }
  }
</script>

{#if mode === 'separator'}
  <Combobox.Separator orientation="vertical" />
{:else if mode === 'ime'}
  <Combobox.Root items={items ?? ['a', 'b', 'c']} {onValueChange}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'manual-unmount'}
  <Combobox.Root
    bind:this={rootInstance}
    open={openProp !== undefined ? openProp : internalOpen}
    onOpenChange={handleLifecycleOpenChange}
    {onOpenChangeComplete}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'manual-unmount-reopen-batch'}
  <Combobox.Root
    bind:this={rootInstance}
    open={internalOpen}
    onOpenChange={handleReopenBatchOpenChange}
    onOpenChangeComplete={handleReopenBatchComplete}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'ssr-input'}
  <Combobox.Root>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner />
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'ssr-trigger'}
  <Combobox.Root>
    <Combobox.Trigger data-testid="trigger" />
    <Combobox.Portal>
      <Combobox.Positioner />
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'ssr-label-inline'}
  <Combobox.Root inline>
    <Combobox.Label data-testid="label">Food</Combobox.Label>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Input data-testid="input" />
  </Combobox.Root>
{:else if mode === 'input-inside-popup-trigger-close'}
  <Combobox.Root items={['One', 'Two', 'Three']}>
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup aria-label="Demo">
          <Combobox.Input data-testid="input" aria-label="combobox-input" />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'input-inside-popup'}
  <Combobox.Root
    items={items ?? ['Apple', 'Banana', 'Cherry']}
    {defaultValue}
    {onValueChange}
    {onOpenChange}
  >
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value placeholder="Select a fruit" />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup aria-label="Fruits">
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'input-group-aria-hide'}
  <Combobox.Root items={['apple', 'banana']}>
    <Combobox.InputGroup data-testid="group">
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger>Open</Combobox.Trigger>
    </Combobox.InputGroup>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'plain-wrapper'}
  <Combobox.Root items={['apple', 'banana']}>
    <div style="padding: 10px">
      <span data-testid="pad">padding</span>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger>Open</Combobox.Trigger>
    </div>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'portalled-content'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
          <FloatingPortal>
            <div>Portalled content</div>
          </FloatingPortal>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'portalled-control'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <RootIndexProbes which="active" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
          <FloatingPortal>
            <button type="button">Portalled control</button>
          </FloatingPortal>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'nested-popover'}
  <Combobox.Root defaultOpen>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
          <Popover.Root>
            <Popover.Trigger>Open nested popover</Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner>
                <Popover.Popup>
                  <button type="button">Nested focusable content</button>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'modal-focus-wrap'}
  <Combobox.Root defaultOpen modal>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
          <button type="button">Extra control</button>
          <Combobox.List>
            <Combobox.Item value="apple">Apple</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'items-undefined'}
  <Combobox.Root {items} defaultOpen>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'hide-trigger-outside'}
  <div>
    <button data-testid="outside">Outside</button>
    <Combobox.Root items={['Apple', 'Banana']}>
      <Combobox.Input data-testid="input" />
      <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else if mode === 'dismiss-closed'}
  <Combobox.Root items={['Apple', 'Banana']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'dismiss-modal-inside'}
  <div>
    <button data-testid="outside">Outside</button>
    <Combobox.Root defaultOpen modal items={['Apple', 'Banana']}>
      <Combobox.Trigger>Open</Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup data-testid="popup" aria-label="Demo">
            <Combobox.Input aria-label="Combobox input" />
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{/if}
