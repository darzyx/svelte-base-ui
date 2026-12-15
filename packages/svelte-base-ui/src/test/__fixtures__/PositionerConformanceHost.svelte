<script lang="ts">
  import { Combobox } from '../../combobox/index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Select } from '../../select/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  export type PositionerConformanceKind =
    'popover' | 'tooltip' | 'preview-card' | 'menu' | 'select' | 'combobox';

  let {
    kind,
    direction = 'ltr',
    open = true,
    wrapperStyle = '',
    triggerStyle = 'width: 72px; height: 36px; box-sizing: border-box; display: block; margin: 0; padding: 0; border: 0;',
    popupStyle = 'width: 52px; height: 24px; box-sizing: border-box;',
    positionerProps = {},
    withViewport = false,
  }: {
    kind: PositionerConformanceKind;
    direction?: 'ltr' | 'rtl';
    open?: boolean;
    wrapperStyle?: string;
    triggerStyle?: string;
    popupStyle?: string;
    positionerProps?: Record<string, any>;
    withViewport?: boolean;
  } = $props();
</script>

{@html `<style>html, body { margin: 0; padding: 0; }</style>`}

<DirectionProvider {direction}>
  <div style={wrapperStyle}>
    {#if kind === 'popover'}
      <Popover.Root bind:open={() => open, () => {}}>
        <Popover.Trigger style={triggerStyle}>T</Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner data-testid="positioner" {...positionerProps}>
            <Popover.Popup style={popupStyle}>
              {#if withViewport}
                <Popover.Viewport>P</Popover.Viewport>
              {:else}
                P
              {/if}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    {:else if kind === 'tooltip'}
      <Tooltip.Root bind:open={() => open, () => {}}>
        <Tooltip.Trigger style={triggerStyle}>T</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
            <Tooltip.Popup style={popupStyle}>
              {#if withViewport}
                <Tooltip.Viewport>P</Tooltip.Viewport>
              {:else}
                P
              {/if}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    {:else if kind === 'preview-card'}
      <PreviewCard.Root bind:open={() => open, () => {}}>
        <PreviewCard.Trigger href="#p" style={triggerStyle}>T</PreviewCard.Trigger>
        <PreviewCard.Portal>
          <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
            <PreviewCard.Popup style={popupStyle}>
              {#if withViewport}
                <PreviewCard.Viewport>P</PreviewCard.Viewport>
              {:else}
                P
              {/if}
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    {:else if kind === 'menu'}
      <Menu.Root bind:open={() => open, () => {}}>
        <Menu.Trigger style={triggerStyle}>T</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner data-testid="positioner" {...positionerProps}>
            <Menu.Popup style={popupStyle}>
              {#if withViewport}
                <Menu.Viewport><Menu.Item>P</Menu.Item></Menu.Viewport>
              {:else}
                <Menu.Item>P</Menu.Item>
              {/if}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    {:else if kind === 'select'}
      <Select.Root bind:open={() => open, () => {}}>
        <Select.Trigger style={triggerStyle}>
          <Select.Value placeholder="T" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            alignItemWithTrigger={false}
            data-testid="positioner"
            {...positionerProps}
          >
            <Select.Popup style={popupStyle}>
              <Select.Item value="a">P</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    {:else if kind === 'combobox'}
      <Combobox.Root items={['Alpha']} bind:open={() => open, () => {}}>
        <Combobox.Input style={triggerStyle} />
        <Combobox.Portal>
          <Combobox.Positioner data-testid="positioner" {...positionerProps}>
            <Combobox.Popup style={popupStyle}>
              <Combobox.List>
                {#snippet item(val)}
                  <Combobox.Item value={val}>{val}</Combobox.Item>
                {/snippet}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    {/if}
  </div>
</DirectionProvider>
