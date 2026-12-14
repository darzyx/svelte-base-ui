<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Select } from '../index.js';
  import { Popover } from '../../popover/index.js';

  let {
    mode = 'touch-reopen-quick',
    onOpenChangeComplete = undefined,
    onListNode = undefined,
    onSubmit = undefined,
    onValueChange = undefined,
    onItemClick = undefined,
  }: {
    mode?:
      | 'touch-reopen-quick'
      | 'touch-close-transition'
      | 'touch-mouseleave-highlight'
      | 'touch-dismiss-recompute'
      | 'touch-scroll-lock-wide'
      | 'touch-scroll-lock-narrow'
      | 'scroll-arrow-exit'
      | 'popover-reopen-aligned'
      | 'popover-reopen-selected'
      | 'popover-modal-nonmodal-select'
      | 'popover-escape-bubble'
      | 'popover-programmatic-open'
      | 'popover-drag-outside'
      | 'readonly-open-typeahead'
      | 'form-external-single'
      | 'form-external-multiple'
      | 'dyn-aligned-reset'
      | 'dyn-aligned-reset-together'
      | 'dyn-aligned-stale-value'
      | 'ta-space-open'
      | 'ta-skip-disabled-open'
      | 'multi-aligned-first-selected'
      | 'multi-scroll-into-view'
      | 'multi-disabled-submit'
      | 'hover-aligned-first'
      | 'aligned-hover-edges'
      | 'aligned-keyboard-grow'
      | 'closing-highlight-anim';
    onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    onListNode?: ((node: HTMLElement) => void) | undefined;
    onSubmit?: ((event: SubmitEvent) => void) | undefined;
    onValueChange?: ((value: any, details: any) => void) | undefined;
    onItemClick?: (() => void) | undefined;
  } = $props();

  const items80 = Array.from({ length: 80 }, (_, index) => `Item ${index + 1}`);
  const items40a = Array.from({ length: 40 }, (_, index) => `opt-${index}`);
  const items100 = Array.from({ length: 100 }, (_, index) => `item ${index}`);
  const items30 = Array.from({ length: 30 }, (_, index) => `Item ${index}`);

  let reopenOpen = $state(false);
  let paddingTop = $state(0);
  let triggerRef = $state<HTMLElement | null>(null);

  $effect.pre(() => {
    if (mode !== 'touch-dismiss-recompute') return;
    const trigger = triggerRef;
    if (!trigger) return;
    void paddingTop;
    const gap = document.documentElement.clientHeight - trigger.getBoundingClientRect().bottom;
    if (Math.abs(gap - 100) <= 1) return;
    paddingTop = paddingTop + gap - 100;
  });

  let progSelectOpen = $state(false);

  let dynGroup = $state<'a' | 'b'>('a');
  let dynVal = $state<string | null>(null);
  let dynOpen = $state(false);
  const dynOptions = $derived(Array.from({ length: 40 }, (_, index) => `${dynGroup}-${index}`));

  const listAttach: Attachment<HTMLElement> = (node) => {
    onListNode?.(node);
  };
</script>

{#if mode === 'touch-reopen-quick'}
  <div>
    {@html `<style>
      @keyframes select-close-test {
        to { opacity: 0; }
      }
      .animation-test-indicator[data-ending-style] {
        animation: select-close-test 20ms linear;
      }
    </style>`}
    <Select.Root modal>
      <Select.Trigger>Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup class="animation-test-indicator">
            <Select.Item>Item</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'touch-close-transition'}
  <div style="padding-top: 80px;">
    {@html `<style>
      @keyframes select-close-test-pos {
        to { opacity: 0; }
      }
      .animation-test-popup[data-ending-style] {
        animation: select-close-test-pos 100ms linear;
      }
    </style>`}
    <Select.Root>
      <Select.Trigger>Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup class="animation-test-popup">
            <Select.Item>Item</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'touch-mouseleave-highlight'}
  <Select.Root>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
          <Select.Item value="c">c</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'touch-dismiss-recompute'}
  <div style={`padding-top: ${paddingTop}px;`}>
    {@html `<style>
      @keyframes select-reopen-test {
        to { opacity: 0; transform: scale(0.9); }
      }
      .reopen-test-popup {
        width: 120px;
        transition: transform 150ms, opacity 150ms;
      }
      .reopen-test-popup[data-starting-style],
      .reopen-test-popup[data-ending-style] {
        animation: select-reopen-test 20ms linear;
      }
      .reopen-test-list {
        max-height: var(--available-height);
        overflow-y: auto;
      }
    </style>`}
    <button data-testid="outside">Outside</button>
    <Select.Root bind:open={reopenOpen} {onOpenChangeComplete}>
      <Select.Trigger bind:ref={triggerRef}>Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner" sideOffset={8}>
          <Select.Popup class="reopen-test-popup">
            <Select.ScrollUpArrow />
            <Select.Arrow />
            <Select.List class="reopen-test-list">
              <div aria-hidden="true" style="height: 75px;">Start</div>
              {#each items80 as item (item)}
                <Select.Item value={item}>{item}</Select.Item>
              {/each}
              <div aria-hidden="true" style="height: 75px;">End</div>
            </Select.List>
            <Select.ScrollDownArrow />
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'touch-scroll-lock-wide'}
  <Select.Root modal>
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" style="width: calc(100vw - 10px);">
        <Select.Popup>
          <Select.Item>1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'touch-scroll-lock-narrow'}
  <Select.Root modal>
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" style="width: 240px;">
        <Select.Popup>
          <Select.Item>1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'scroll-arrow-exit'}
  <div>
    {@html `<style>
      @keyframes select-scroll-arrow-close-test {
        to { opacity: 0; }
      }
      .animation-test-scroll-arrow[data-ending-style] {
        animation: select-scroll-arrow-close-test 100ms linear;
      }
    </style>`}
    <Select.Root bind:open={() => true, () => {}}>
      <Select.Trigger>Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={false}>
          <Select.Popup>
            <Select.List>
              {#snippet render(props)}
                <div {@attach listAttach} {...props}>
                  <Select.Item value="one">One</Select.Item>
                  <Select.Item value="two">Two</Select.Item>
                  <Select.Item value="three">Three</Select.Item>
                </div>
              {/snippet}
            </Select.List>
            <Select.ScrollDownArrow
              class="animation-test-scroll-arrow"
              data-testid="scroll-arrow"
            />
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'popover-reopen-aligned'}
  <div>
    <Popover.Root defaultOpen>
      <Popover.Trigger>Open popover</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup data-testid="popover-popup">
            <Select.Root defaultValue="gala">
              <Select.Trigger data-testid="select-trigger">
                <Select.Value placeholder="Pick one" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner alignItemWithTrigger>
                  <Select.Popup>
                    <Select.Item value="gala">Gala</Select.Item>
                    <Select.Item value="fuji">Fuji</Select.Item>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </div>
{:else if mode === 'popover-reopen-selected'}
  <Popover.Root>
    <Popover.Trigger>Open popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup" initialFocus={false}>
          <Select.Root>
            <Select.Label>Apple</Select.Label>
            <Select.Trigger data-testid="select-trigger">
              <Select.Value placeholder="Select apple" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner sideOffset={8}>
                <Select.Popup>
                  <Select.ScrollUpArrow />
                  <Select.List>
                    <Select.Item value="gala">Gala</Select.Item>
                    <Select.Item value="fuji">Fuji</Select.Item>
                    <Select.Item value="honeycrisp">Honeycrisp</Select.Item>
                  </Select.List>
                  <Select.ScrollDownArrow />
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'popover-modal-nonmodal-select'}
  <Popover.Root defaultOpen modal>
    <Popover.Trigger>Open popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <Select.Root modal={false}>
            <Select.Trigger data-testid="select-trigger">
              <Select.Value placeholder="Pick one" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner alignItemWithTrigger>
                <Select.Popup>
                  <Select.Item value="one">One</Select.Item>
                  <Select.Item value="two">Two</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'popover-escape-bubble'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Open popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <Select.Root modal={false}>
            <Select.Trigger data-testid="select-trigger">
              <Select.Value placeholder="Pick one" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup>
                  <Select.Item value="one">One</Select.Item>
                  <Select.Item value="two">Two</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'popover-programmatic-open'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Open popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <button type="button" onclick={() => (progSelectOpen = true)}>
            Open select programmatically
          </button>
          <Select.Root bind:open={progSelectOpen}>
            <Select.Trigger data-testid="select-trigger">
              <Select.Value placeholder="Pick one" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup>
                  <Select.Item value="one">One</Select.Item>
                  <Select.Item value="two">Two</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'popover-drag-outside'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Open popover</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup data-testid="popover-popup">
          <Select.Root>
            <Select.Trigger data-testid="select-trigger">
              <Select.Value placeholder="Pick one" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner alignItemWithTrigger>
                <Select.Popup>
                  <Select.Item value="one">One</Select.Item>
                  <Select.Item value="two">Two</Select.Item>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if mode === 'readonly-open-typeahead'}
  <Select.Root defaultOpen {onValueChange} readOnly>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">apple</Select.Item>
          <Select.Item value="banana">banana</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'form-external-single'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Select.Root name="country" form="external-form" defaultValue="US">
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="US">United States</Select.Item>
          <Select.Item value="CA">Canada</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'form-external-multiple'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Select.Root multiple name="countries" form="external-form" value={['US', 'CA']}>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="US">United States</Select.Item>
          <Select.Item value="CA">Canada</Select.Item>
          <Select.Item value="AU">Australia</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'dyn-aligned-reset'}
  <div style="padding-top: 120px; padding-left: 32px;">
    <button
      data-testid="replace-options"
      onclick={() => {
        dynGroup = 'b';
        dynVal = null;
      }}
    >
      Replace options
    </button>
    <Select.Root bind:value={dynVal}>
      <Select.Trigger data-testid="trigger" style="width: 160px; height: 36px;">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="max-height: none; min-height: 100px;">
            {#each dynOptions as option, index (index)}
              <Select.Item value={option}>
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'dyn-aligned-reset-together'}
  <div style="padding-top: 120px; padding-left: 32px;">
    <button
      data-testid="replace-options-and-open"
      onclick={() => {
        dynGroup = 'b';
        dynVal = null;
        dynOpen = true;
      }}
    >
      Replace options and open
    </button>
    <Select.Root bind:value={dynVal} bind:open={dynOpen}>
      <Select.Trigger data-testid="trigger" style="width: 160px; height: 36px;">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="max-height: none; min-height: 100px;">
            {#each dynOptions as option, index (index)}
              <Select.Item value={option}>
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'dyn-aligned-stale-value'}
  <div style="padding-top: 120px; padding-left: 32px;">
    <button
      data-testid="replace-options-and-open"
      onclick={() => {
        dynGroup = 'b';
        dynOpen = true;
      }}
    >
      Replace options and open
    </button>
    <Select.Root bind:value={dynVal} bind:open={dynOpen}>
      <Select.Trigger data-testid="trigger" style="width: 160px; height: 36px;">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="max-height: none; min-height: 100px;">
            {#each dynOptions as option, index (index)}
              <Select.Item value={option}>
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'ta-space-open'}
  <Select.Root defaultOpen {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one" onclick={() => onItemClick?.()}>Item One</Select.Item>
          <Select.Item value="two" onclick={() => onItemClick?.()}>Item Two</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'ta-skip-disabled-open'}
  <Select.Root defaultOpen>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apricot" disabled>apricot</Select.Item>
          <Select.Item value="avocado">avocado</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-aligned-first-selected'}
  <div style="padding-top: 120px; padding-left: 32px;">
    <Select.Root multiple defaultValue={['opt-10', 'opt-30']}>
      <Select.Trigger data-testid="trigger" style="width: 160px; height: 36px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup" style="max-height: none; min-height: 100px;">
            {#each items40a as option (option)}
              <Select.Item value={option}>
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'multi-scroll-into-view'}
  <Select.Root multiple defaultValue={['item 80', 'item 90']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup style="max-height: 200px; overflow-y: auto;">
          {#each items100 as option (option)}
            <Select.Item value={option}>
              <Select.ItemText>{option}</Select.ItemText>
            </Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'multi-disabled-submit'}
  <form onsubmit={onSubmit}>
    <Select.Root multiple disabled name="select" value={['a', 'c']}>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
            <Select.Item value="c">c</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button type="submit">Submit</button>
  </form>
{:else if mode === 'hover-aligned-first'}
  <div style="padding-top: 120px; padding-left: 24px;">
    <Select.Root>
      <Select.Trigger data-testid="trigger" style="width: 120px; height: 36px;">
        <Select.Value placeholder="Pick one" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup style="max-height: none;">
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
            <Select.Item value="c">c</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'aligned-hover-edges'}
  <div style="padding-top: 240px;">
    <Select.Root defaultValue="Item 15">
      <Select.Trigger data-testid="trigger" style="height: 30px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup" style="max-height: 200px;">
            {#each items30 as item (item)}
              <Select.Item value={item} style="height: 30px;">{item}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'aligned-keyboard-grow'}
  <div style="position: fixed; left: 20px; bottom: 160px;">
    <Select.Root defaultValue="Item 1">
      <Select.Trigger data-testid="trigger" style="height: 30px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup data-testid="popup" style="max-height: 400px;">
            {#each items30 as item (item)}
              <Select.Item value={item} style="height: 30px;">
                <Select.ItemText>{item}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'closing-highlight-anim'}
  {@html `<style>
    @keyframes select-test-exit { to { opacity: 0; } }
    .select-test-exit[data-ending-style] { animation: select-test-exit 10s; }
  </style>`}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup class="select-test-exit" data-testid="popup">
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
