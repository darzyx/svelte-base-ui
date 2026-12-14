<script lang="ts">
  import { Tooltip } from '../../index.js';
  import type { TooltipRootChangeEventDetails } from '../../types.js';

  interface Props {
    scenario:
      | 'basic'
      | 'siblings'
      | 'third-level'
      | 'zero-delay'
      | 'disabled-outer-zero-delay'
      | 'provider-reopen'
      | 'provider-reopen-controlled'
      | 'detached-parent'
      | 'delayed-outer'
      | 'delayed-outer-inner-zero'
      | 'delayed-outer-long-inner'
      | 'focus-outer'
      | 'controlled-outer'
      | 'focus-inner-provider-zero'
      | 'focus-inner-blur-sibling'
      | 'disabled-inner'
      | 'shadow-root'
      | 'empty-composed-path'
      | 'provider-delay-zero';
    delay?: number;
    openDelay?: number;
    onOpenChange?: (open: boolean, details: TooltipRootChangeEventDetails) => void;
  }

  let { scenario, delay = 100, openDelay = 600, onOpenChange }: Props = $props();

  let controlledOuterOpen = $state(false);
  const rowHandle = Tooltip.createHandle<string>();
</script>

{#if scenario === 'basic'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'siblings'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          Outer
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-a-trigger">Inner A</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-a-popup">Inner A tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-b-trigger">Inner B</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-b-popup">Inner B tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'third-level'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="grandparent-trigger">
      {#snippet render(props)}
        <span {...props}>
          Grandparent
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="parent-trigger">
              {#snippet render(parentProps)}
                <span {...parentProps}>
                  Parent
                  <Tooltip.Root>
                    <Tooltip.Trigger data-testid="child-trigger">Child</Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Positioner>
                        <Tooltip.Popup data-testid="child-popup">Child tooltip</Tooltip.Popup>
                      </Tooltip.Positioner>
                    </Tooltip.Portal>
                  </Tooltip.Root>
                </span>
              {/snippet}
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="parent-popup">Parent tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="grandparent-popup">Grandparent tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'zero-delay'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger" delay={0}>
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'disabled-outer-zero-delay'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger" delay={0} disabled>
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'provider-reopen'}
  <Tooltip.Provider {delay}>
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="outer-trigger">
        {#snippet render(props)}
          <span {...props}>
            <span data-testid="outer-area">Outer</span>
            <Tooltip.Root>
              <Tooltip.Trigger data-testid="inner-trigger" delay={delay * 10}>
                Inner
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner>
                  <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </span>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'provider-reopen-controlled'}
  <div>
    <button
      data-testid="open-outer"
      onclick={() => (controlledOuterOpen = true)}
      type="button"
    >
      Open outer
    </button>
    <Tooltip.Provider {delay}>
      <Tooltip.Root
        open={controlledOuterOpen}
        onOpenChange={(nextOpen: boolean, details: TooltipRootChangeEventDetails) => {
          onOpenChange?.(nextOpen, details);
          controlledOuterOpen = nextOpen;
        }}
      >
        <Tooltip.Trigger data-testid="outer-trigger">
          {#snippet render(props)}
            <span {...props}>
              <span data-testid="outer-area">Outer</span>
              <Tooltip.Root>
                <Tooltip.Trigger data-testid="inner-trigger" delay={delay * 10}>
                  Inner
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            </span>
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  </div>
{:else if scenario === 'detached-parent'}
  <Tooltip.Provider {delay}>
    <Tooltip.Trigger handle={rowHandle} payload="Row" data-testid="outer-trigger">
      {#snippet render(props)}
        <div {...props}>
          <span data-testid="outer-area">Row</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" delay={0}>Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
      {/snippet}
    </Tooltip.Trigger>

    <Tooltip.Root handle={rowHandle}>
      {#snippet children({ payload })}
        <Tooltip.Portal>
          <Tooltip.Positioner>
            <Tooltip.Popup data-testid="outer-popup">{payload} tooltip</Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'delayed-outer'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger" {delay}>
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'delayed-outer-inner-zero'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger" {delay}>
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" delay={0}>Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'delayed-outer-long-inner'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger" {delay}>
      {#snippet render(props)}
        <span {...props}>
          <span data-testid="outer-area">Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" delay={delay * 10}>Inner</Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'focus-outer'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <span {...props} tabindex={0}>
          <span>Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" delay={openDelay * 10}>
              Inner
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'controlled-outer'}
  <Tooltip.Root open {onOpenChange}>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          <span>Outer</span>
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" delay={openDelay * 10}>
              Inner
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'focus-inner-provider-zero'}
  <Tooltip.Provider delay={0}>
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="outer-trigger">
        {#snippet render(props)}
          <div {...props}>
            row label
            <Tooltip.Root>
              <Tooltip.Trigger data-testid="inner-trigger">button with tooltip</Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner>
                  <Tooltip.Popup data-testid="inner-popup">inner popup</Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="outer-popup">outer popup</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'focus-inner-blur-sibling'}
  <Tooltip.Provider delay={0}>
    <Tooltip.Root open={false}>
      <Tooltip.Trigger data-testid="outer-trigger">
        {#snippet render(props)}
          <div {...props}>
            row label
            <Tooltip.Root>
              <Tooltip.Trigger data-testid="inner-trigger">button with tooltip</Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner>
                  <Tooltip.Popup data-testid="inner-popup">inner popup</Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
            <button data-testid="after" type="button">button</button>
          </div>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="outer-popup">outer popup</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'disabled-inner'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          Outer
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger" disabled>
              Inner (disabled)
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'shadow-root'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          Outer
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">
              {#snippet render(innerProps)}
                <div {...innerProps}>Inner</div>
              {/snippet}
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner>
                <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'empty-composed-path'}
  <Tooltip.Root>
    <Tooltip.Trigger data-testid="outer-trigger">
      {#snippet render(props)}
        <span {...props}>
          Outer
          <Tooltip.Root>
            <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
          </Tooltip.Root>
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'provider-delay-zero'}
  <Tooltip.Provider delay={0}>
    <Tooltip.Root>
      <Tooltip.Trigger data-testid="outer-trigger">
        {#snippet render(props)}
          <span {...props}>
            <span data-testid="outer-area">Outer</span>
            <Tooltip.Root>
              <Tooltip.Trigger data-testid="inner-trigger">Inner</Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner>
                  <Tooltip.Popup data-testid="inner-popup">Inner tooltip</Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </span>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup data-testid="outer-popup">Outer tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{/if}
