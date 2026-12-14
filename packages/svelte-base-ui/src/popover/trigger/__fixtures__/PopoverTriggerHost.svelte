<script lang="ts">
  import { Popover } from '../../index.js';

  let {
    scenario = 'disabled',
  }: {
    scenario?:
      | 'orphan'
      | 'disabled'
      | 'disabled-custom'
      | 'disabled-hover'
      | 'multi-touch-hover'
      | 'style-click'
      | 'style-hover'
      | 'style-hover-click-delay0'
      | 'style-hover-click'
      | 'patient-click'
      | 'hover-delay-300'
      | 'hover-delay-100'
      | 'div-trigger-keys';
  } = $props();
</script>

{#if scenario === 'orphan'}
  <Popover.Trigger>Toggle</Popover.Trigger>
{:else if scenario === 'disabled'}
  <Popover.Root>
    <Popover.Trigger disabled />
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'disabled-custom'}
  <Popover.Root>
    <Popover.Trigger disabled nativeButton={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'disabled-hover'}
  <Popover.Root>
    <Popover.Trigger disabled openOnHover delay={0} nativeButton={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'multi-touch-hover'}
  <Popover.Root>
    {#snippet children({ payload })}
      <Popover.Trigger
        payload="One"
        openOnHover
        delay={0}
        closeDelay={0}
        style={{ pointerEvents: 'none' }}
      >
        One
      </Popover.Trigger>
      <Popover.Trigger
        payload="Two"
        openOnHover
        delay={0}
        closeDelay={0}
        style={{ pointerEvents: 'none' }}
      >
        Two
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <span data-testid="content">{payload as string}</span>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    {/snippet}
  </Popover.Root>
{:else if scenario === 'style-click'}
  <Popover.Root>
    <Popover.Trigger />
  </Popover.Root>
{:else if scenario === 'style-hover'}
  <Popover.Root>
    <Popover.Trigger openOnHover delay={0} />
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'style-hover-click-delay0'}
  <Popover.Root>
    <Popover.Trigger delay={0} openOnHover />
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'style-hover-click'}
  <Popover.Root>
    <Popover.Trigger openOnHover />
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'patient-click'}
  <Popover.Root>
    <Popover.Trigger delay={0} openOnHover />
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup />
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'hover-delay-300'}
  <Popover.Root>
    <Popover.Trigger openOnHover delay={300}>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'hover-delay-100'}
  <Popover.Root>
    <Popover.Trigger openOnHover delay={100}>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>Content</Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if scenario === 'div-trigger-keys'}
  <div>
    <Popover.Root>
      <Popover.Trigger nativeButton={false} data-testid="div-trigger">
        {#snippet render(props)}
          <div {...props}>Toggle</div>
        {/snippet}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>Content</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    <button data-testid="other-button">Other button</button>
  </div>
{/if}
