<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Select } from '../index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';

  let {
    mode = 'zoom',
    onTriggerNode = undefined,
    onValueNode = undefined,
    onPositionerNode = undefined,
    onPopupNode = undefined,
    onListNode = undefined,
    onSelectedTextNode = undefined,
    popupMaxHeight = 'none',
    uncontrolledOpen = false,
    useCustomAnchor = false,
  }: {
    mode?:
      | 'zoom'
      | 'ltr'
      | 'ltr-padding'
      | 'rtl'
      | 'rtl-no-text'
      | 'reopen-align'
      | 'rtl-docs'
      | 'zoom-scroll'
      | 'short-popup-1px'
      | 'fractional-min-height'
      | 'aligned-scroll'
      | 'popup-self-scroller';
    onTriggerNode?: ((node: HTMLElement) => void) | undefined;
    onValueNode?: ((node: HTMLElement) => void) | undefined;
    onPositionerNode?: ((node: HTMLElement) => void) | undefined;
    onPopupNode?: ((node: HTMLElement) => void) | undefined;
    onListNode?: ((node: HTMLElement) => void) | undefined;
    onSelectedTextNode?: ((node: HTMLElement) => void) | undefined;
    popupMaxHeight?: string;
    uncontrolledOpen?: boolean;
    useCustomAnchor?: boolean;
  } = $props();

  let rtlOpen = $state(false);
  let anchorEl = $state<HTMLDivElement | null>(null);

  const RTL_FIXTURE_OPTIONS = [
    { value: 'first', label: 'الخيار الأول' },
    { value: 'selected', label: 'الخيار المحدد' },
    { value: 'third', label: 'الخيار الثالث' },
  ];

  const RTL_FIXTURE_CSS = `
    .rtlFixtureRoot {
      width: 240px;
      margin-left: 100px;
      padding-top: 96px;
      direction: rtl;
    }

    .rtlFixtureTrigger {
      box-sizing: border-box;
      display: flex;
      justify-content: flex-end;
      height: 2.5rem;
      width: 160px;
      padding-inline-start: 28px;
      padding-inline-end: 12px;
      font-size: 1rem;
      line-height: 1.5rem;
      direction: rtl;
    }

    .rtlFixturePositioner,
    .rtlFixturePopup,
    .rtlFixtureItem {
      direction: rtl;
    }

    .rtlFixturePopup {
      box-sizing: border-box;
      min-width: var(--anchor-width);
    }

    .rtlFixturePopup[data-side='none'] {
      min-width: calc(var(--anchor-width) + 1rem);
    }

    .rtlFixtureList {
      padding-block: 0.25rem;
      max-height: var(--available-height);
    }

    .rtlFixtureItem {
      box-sizing: border-box;
      padding-block: 0.5rem;
      padding-inline-start: 1rem;
      padding-inline-end: 0.625rem;
      display: grid;
      gap: 0.5rem;
      align-items: center;
      grid-template-columns: 0.75rem 1fr;
    }

    [data-side='none'] .rtlFixtureItem {
      padding-inline-start: 3rem;
    }

    .rtlFixtureIndicator {
      grid-column: 1;
    }

    .rtlFixtureText {
      grid-column: 2;
    }
  `;

  function makeAttach(cb?: ((node: HTMLElement) => void) | undefined): Attachment<HTMLElement> {
    return (node) => {
      cb?.(node);
    };
  }

  const triggerAttach = makeAttach((n) => onTriggerNode?.(n));
  const valueAttach = makeAttach((n) => onValueNode?.(n));
  const positionerAttach = makeAttach((n) => onPositionerNode?.(n));
  const popupAttach = makeAttach((n) => onPopupNode?.(n));
  const listAttach = makeAttach((n) => onListNode?.(n));
  const selectedTextAttach = makeAttach((n) => onSelectedTextNode?.(n));

  const itemStyle = 'padding: 8px 16px 8px 10px; font-size: 14px; line-height: 16px;';
</script>

{#if mode === 'zoom'}
  <div style="padding-top: 100px; padding-left: 10px;">
    <Select.Root bind:open={() => true, () => {}} defaultValue="css-modules">
      <Select.Trigger data-testid="trigger" style="width: 108px; height: 30px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup data-testid="popup" style="max-height: none;">
            <Select.Item value="css-modules">
              <Select.ItemText>CSS Modules</Select.ItemText>
            </Select.Item>
            <Select.Item value="tailwind-v4">
              <Select.ItemText>Tailwind v4</Select.ItemText>
            </Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'ltr'}
  <div dir="ltr" style="margin-left: 100px; min-height: 600px; padding-top: 96px;">
    <DirectionProvider direction="ltr">
      <Select.Root bind:open={() => true, () => {}} defaultValue="with-longer-label">
        <Select.Trigger
          style="width: 160px; display: flex; justify-content: flex-start; padding-inline-start: 12px; padding-inline-end: 28px;"
        >
          <Select.Value data-testid="value">
            With longer label
          </Select.Value>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner data-testid="positioner">
            <Select.Popup style="width: 180px; max-height: none;">
              <Select.Item value="with-longer-label">
                <Select.ItemText
                  data-testid="item-text"
                  style="padding-inline-start: 24px; padding-inline-end: 8px;"
                >
                  With longer label
                </Select.ItemText>
              </Select.Item>
              <Select.Item value="other">
                <Select.ItemText>Other option</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </DirectionProvider>
  </div>
{:else if mode === 'ltr-padding'}
  <div dir="ltr" style="margin-left: 100px; min-height: 600px; padding-top: 96px;">
    <DirectionProvider direction="ltr">
      <Select.Root bind:open={() => true, () => {}} defaultValue="with-longer-label">
        <Select.Trigger
          style="width: 160px; display: flex; justify-content: flex-start; padding-inline-start: 12px; padding-inline-end: 28px;"
        >
          <Select.Value data-testid="value">
            With longer label
          </Select.Value>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner data-testid="positioner">
            <Select.Popup
              style="width: 220px; max-height: none; box-sizing: border-box; border: 4px solid transparent; padding-inline-start: 20px; padding-inline-end: 12px;"
            >
              <Select.Item value="with-longer-label">
                <Select.ItemText
                  data-testid="item-text"
                  style="padding-inline-start: 24px; padding-inline-end: 8px;"
                >
                  With longer label
                </Select.ItemText>
              </Select.Item>
              <Select.Item value="other">
                <Select.ItemText>Other option</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </DirectionProvider>
  </div>
{:else if mode === 'rtl'}
  <div dir="rtl" style="margin-left: 100px; min-height: 600px; padding-top: 96px;">
    <DirectionProvider direction="rtl">
      <Select.Root bind:open={() => true, () => {}} defaultValue="with-longer-label">
        <Select.Trigger
          style="width: 160px; display: flex; justify-content: flex-end; padding-inline-start: 28px; padding-inline-end: 12px;"
        >
          <Select.Value data-testid="value">
            With longer label
          </Select.Value>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner data-testid="positioner">
            <Select.Popup style="width: 180px; max-height: none;">
              <Select.Item value="with-longer-label">
                <Select.ItemText
                  data-testid="item-text"
                  style="padding-inline-start: 8px; padding-inline-end: 24px;"
                >
                  With longer label
                </Select.ItemText>
              </Select.Item>
              <Select.Item value="other">
                <Select.ItemText>Other option</Select.ItemText>
              </Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </DirectionProvider>
  </div>
{:else if mode === 'rtl-no-text'}
  <div dir="rtl" style="width: 280px; margin-left: 100px; min-height: 600px; padding-top: 96px;">
    <DirectionProvider direction="rtl">
      <Select.Root bind:open={() => true, () => {}}>
        <Select.Trigger
          data-testid="trigger"
          style="width: 160px; display: flex; justify-content: flex-end; padding-inline-start: 28px; padding-inline-end: 12px;"
        >
          <Select.Value placeholder="اختر لهجة" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner data-testid="positioner">
            <Select.Popup style="width: 180px; max-height: none;">
              <Select.Item value="with-longer-label">With longer label</Select.Item>
              <Select.Item value="other">Other option</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </DirectionProvider>
  </div>
{:else if mode === 'reopen-align'}
  <div style="margin-left: 100px; min-height: 600px; padding-top: 96px;">
    <Select.Root>
      <Select.Trigger
        data-testid="trigger"
        style="box-sizing: border-box; width: 176px; height: 40px; display: flex; align-items: center; justify-content: flex-start; padding-inline-start: 14px;"
      >
        <Select.Value data-testid="value" placeholder="Select produce" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="width: 220px; max-height: none;">
            <Select.List style="padding-block: 4px; overflow-y: auto;">
              <Select.Group>
                <Select.GroupLabel style="padding: 8px 16px 4px 30px; font-size: 11px; line-height: 16px;">
                  Fruits
                </Select.GroupLabel>
                <Select.Item value="apple" style={itemStyle}>
                  <Select.ItemText data-testid="first-item-text">Apple</Select.ItemText>
                </Select.Item>
                <Select.Item value="banana" style={itemStyle}>
                  <Select.ItemText data-testid="selected-item-text">Banana</Select.ItemText>
                </Select.Item>
              </Select.Group>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'rtl-docs'}
  <div
    dir="rtl"
    class="rtlFixtureRoot"
    bind:this={anchorEl}
    style={useCustomAnchor ? 'width: 240px;' : undefined}
  >
    {@html `<style>${RTL_FIXTURE_CSS}</style>`}
    <DirectionProvider direction="rtl">
      <Select.Root defaultValue="selected" bind:open={rtlOpen}>
        <Select.Trigger class="rtlFixtureTrigger">
          <Select.Value data-testid="value">
            {#snippet children(value)}
              {RTL_FIXTURE_OPTIONS.find((option) => option.value === value)?.label ?? 'اختر'}
            {/snippet}
          </Select.Value>
        </Select.Trigger>

        <Select.Portal>
          <Select.Positioner
            anchor={useCustomAnchor ? anchorEl : undefined}
            class="rtlFixturePositioner"
            data-testid="positioner"
            dir="rtl"
            sideOffset={8}
          >
            <Select.Popup class="rtlFixturePopup" dir="rtl">
              <Select.List class="rtlFixtureList">
                {#each RTL_FIXTURE_OPTIONS as { label, value } (value)}
                  <Select.Item {value} class="rtlFixtureItem">
                    <Select.ItemIndicator class="rtlFixtureIndicator">✓</Select.ItemIndicator>
                    <Select.ItemText
                      class="rtlFixtureText"
                      data-testid={value === 'selected' ? 'item-text' : undefined}
                    >
                      {label}
                    </Select.ItemText>
                  </Select.Item>
                {/each}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </DirectionProvider>
  </div>
{:else if mode === 'zoom-scroll'}
  <div style="padding-top: 100px; padding-left: 10px;">
    <Select.Root bind:open={() => true, () => {}} defaultValue="item-1">
      <Select.Trigger data-testid="trigger" style="width: 108px; height: 30px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup data-testid="popup" style="max-height: 225.538px;">
            <Select.List data-testid="list">
              <Select.Item value="item-1">Item 1</Select.Item>
              <Select.Item value="item-2">Item 2</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'short-popup-1px' || mode === 'fractional-min-height'}
  <Select.Root bind:open={() => true, () => {}} defaultValue="1">
    <Select.Trigger data-testid="trigger">
      {#snippet render(props)}
        <button {@attach triggerAttach} {...props}>Trigger</button>
      {/snippet}
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner">
        {#snippet render(props)}
          <div {@attach positionerAttach} {...props}>
            <Select.Popup
              data-testid="popup"
              style={mode === 'fractional-min-height' ? 'min-height: 65px;' : undefined}
            >
              {#snippet render(popupProps)}
                <div {@attach popupAttach} {...popupProps}>
                  <Select.Item value="1">Item 1</Select.Item>
                  <Select.Item value="2">Item 2</Select.Item>
                </div>
              {/snippet}
            </Select.Popup>
          </div>
        {/snippet}
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'aligned-scroll'}
  {#if uncontrolledOpen}
    <Select.Root defaultOpen defaultValue="selected">
      <Select.Trigger data-testid="trigger">
        {#snippet render(props)}
          <button {@attach triggerAttach} {...props}>
            <Select.Value data-testid="value">
              {#snippet render(valueProps)}
                <span {@attach valueAttach} {...valueProps}>Selected</span>
              {/snippet}
            </Select.Value>
          </button>
        {/snippet}
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          {#snippet render(props)}
            <div {@attach positionerAttach} {...props}>
              <Select.Popup data-testid="popup" style={`max-height: ${popupMaxHeight};`}>
                <Select.List data-testid="list">
                  {#snippet render(listProps)}
                    <div {@attach listAttach} {...listProps}>
                      <Select.Item value="selected">
                        <Select.ItemText data-testid="selected-text">
                          {#snippet render(textProps)}
                            <div {@attach selectedTextAttach} {...textProps}>Selected</div>
                          {/snippet}
                        </Select.ItemText>
                      </Select.Item>
                      <Select.Item value="other">
                        <Select.ItemText>Other</Select.ItemText>
                      </Select.Item>
                    </div>
                  {/snippet}
                </Select.List>
              </Select.Popup>
            </div>
          {/snippet}
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {:else}
    <Select.Root bind:open={() => true, () => {}} defaultValue="selected">
      <Select.Trigger data-testid="trigger">
        {#snippet render(props)}
          <button {@attach triggerAttach} {...props}>
            <Select.Value data-testid="value">
              {#snippet render(valueProps)}
                <span {@attach valueAttach} {...valueProps}>Selected</span>
              {/snippet}
            </Select.Value>
          </button>
        {/snippet}
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          {#snippet render(props)}
            <div {@attach positionerAttach} {...props}>
              <Select.Popup data-testid="popup" style={`max-height: ${popupMaxHeight};`}>
                <Select.List data-testid="list">
                  {#snippet render(listProps)}
                    <div {@attach listAttach} {...listProps}>
                      <Select.Item value="selected">
                        <Select.ItemText data-testid="selected-text">
                          {#snippet render(textProps)}
                            <div {@attach selectedTextAttach} {...textProps}>Selected</div>
                          {/snippet}
                        </Select.ItemText>
                      </Select.Item>
                      <Select.Item value="other">
                        <Select.ItemText>Other</Select.ItemText>
                      </Select.Item>
                    </div>
                  {/snippet}
                </Select.List>
              </Select.Popup>
            </div>
          {/snippet}
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {/if}
{:else if mode === 'popup-self-scroller'}
  <Select.Root bind:open={() => true, () => {}} defaultValue="selected">
    <Select.Trigger data-testid="trigger">
      {#snippet render(props)}
        <button {@attach triggerAttach} {...props}>
          <Select.Value>
            {#snippet render(valueProps)}
              <span {@attach valueAttach} {...valueProps}>Selected</span>
            {/snippet}
          </Select.Value>
        </button>
      {/snippet}
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner">
        {#snippet render(props)}
          <div {@attach positionerAttach} {...props}>
            <Select.Popup data-testid="popup" style="max-height: none;">
              {#snippet render(popupProps)}
                <div {@attach popupAttach} {...popupProps}>
                  <Select.Item value="selected">
                    <Select.ItemText>Selected</Select.ItemText>
                  </Select.Item>
                  <Select.Item value="other">
                    <Select.ItemText>Other</Select.ItemText>
                  </Select.Item>
                </div>
              {/snippet}
            </Select.Popup>
          </div>
        {/snippet}
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
