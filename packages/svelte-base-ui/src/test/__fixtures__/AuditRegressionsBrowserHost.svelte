<script lang="ts">
  import { Menu } from '../../menu/index.js';
  import { ContextMenu } from '../../context-menu/index.js';
  import { NavigationMenu } from '../../navigation-menu/index.js';
  import { Slider } from '../../slider/index.js';
  import { NumberField } from '../../number-field/index.js';
  import { Select } from '../../select/index.js';

  let {
    mode = 'menu-tab',
  }: {
    mode?:
      | 'menu-tab'
      | 'context-dismiss'
      | 'nav-tab'
      | 'nav-resize'
      | 'slider-focus'
      | 'slider-edge'
      | 'number-type'
      | 'select-required'
      | 'select-aligned';
  } = $props();

  let sliderVal = $state<number>(50);
  let selectedPet = $state<string | null>(null);
  let alignedPet = $state<string | null>('dog');
</script>

{#if mode === 'menu-tab'}
  <Menu.Root>
    <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup data-testid="popup">
          <Menu.Item data-testid="item-1">One</Menu.Item>
          <Menu.Item data-testid="item-2">Two</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <button type="button" data-testid="after">After</button>
{:else if mode === 'context-dismiss'}
  <ContextMenu.Root>
    <ContextMenu.Trigger
      data-testid="ctx-trigger"
      style="width: 200px; height: 120px; border: 1px solid #ccc;"
    >
      Right-click here
    </ContextMenu.Trigger>
    <ContextMenu.Portal>
      <ContextMenu.Positioner>
        <ContextMenu.Popup data-testid="ctx-popup">
          <ContextMenu.Item data-testid="ctx-item">Action</ContextMenu.Item>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  </ContextMenu.Root>
{:else if mode === 'nav-tab'}
  <NavigationMenu.Root>
    <NavigationMenu.List>
      <NavigationMenu.Item value="docs">
        <NavigationMenu.Trigger data-testid="nav-trigger">Docs</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <a href="#guide" data-testid="nav-link" style="display:block;padding:12px;">Guide</a>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="nav-pos">
        <NavigationMenu.Popup data-testid="nav-popup" style="min-width:120px;min-height:40px;">
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if mode === 'nav-resize'}
  <NavigationMenu.Root>
    <NavigationMenu.List style="display: flex; gap: 16px; list-style: none; padding: 0;">
      <NavigationMenu.Item value="narrow">
        <NavigationMenu.Trigger data-testid="nav-trigger-narrow">Narrow</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <a href="#n" data-testid="nav-link-narrow" style="display:block;width:120px;height:40px;">
            Small
          </a>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      <NavigationMenu.Item value="wide">
        <NavigationMenu.Trigger data-testid="nav-trigger-wide">Wide</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          <a href="#w" data-testid="nav-link-wide" style="display:block;width:360px;height:80px;">
            Wide Content Panel
          </a>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner data-testid="nav-pos">
        <NavigationMenu.Popup
          data-testid="nav-popup"
          style="width: var(--popup-width); height: var(--popup-height);"
        >
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
  <button type="button" data-testid="nav-after">After Nav</button>
{:else if mode === 'slider-edge'}
  <Slider.Root defaultValue={0} min={0} max={100} thumbAlignment="edge">
    <Slider.Control
      data-testid="slider-control"
      style="width: 200px; height: 24px; position: relative; display: flex; align-items: center;"
    >
      <Slider.Track style="width: 100%; height: 4px; position: relative; background: #ddd;">
        <Slider.Indicator data-testid="slider-indicator" style="background: #000;" />
        <Slider.Thumb
          data-testid="slider-thumb"
          style="width: 20px; height: 20px; background: #000;"
        />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
{:else if mode === 'select-aligned'}
  <div style="padding-top: 200px; padding-left: 100px;">
    <Select.Root bind:value={alignedPet}>
      <Select.Trigger data-testid="select-trigger" style="height: 36px; padding: 0 12px;">
        <Select.Value data-testid="select-value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={true} data-testid="select-positioner">
          <Select.Popup data-testid="select-popup" style="background: #fff; border: 1px solid #ccc;">
            <Select.Item value="cat" data-testid="opt-cat" style="height: 36px; line-height: 36px;">
              <Select.ItemText>Cat</Select.ItemText>
            </Select.Item>
            <Select.Item value="dog" data-testid="opt-dog" style="height: 36px; line-height: 36px;">
              <Select.ItemText data-testid="opt-dog-text">Dog</Select.ItemText>
            </Select.Item>
            <Select.Item value="bird" data-testid="opt-bird" style="height: 36px; line-height: 36px;">
              <Select.ItemText>Bird</Select.ItemText>
            </Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'slider-focus'}
  <Slider.Root bind:value={sliderVal} min={0} max={100} step={1}>
    <Slider.Control
      data-testid="slider-control"
      style="width: 200px; height: 24px; position: relative; display: flex; align-items: center;"
    >
      <Slider.Track style="width: 100%; height: 4px; position: relative; background: #ddd;">
        <Slider.Indicator style="background: #000;" />
        <Slider.Thumb
          data-testid="slider-thumb"
          style="width: 16px; height: 16px; background: #000;"
        />
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
  <span data-testid="slider-value">{sliderVal}</span>
{:else if mode === 'number-type'}
  <NumberField.Root defaultValue={10} min={10}>
    <NumberField.Input data-testid="nf-input" />
  </NumberField.Root>
{:else if mode === 'select-required'}
  <form data-testid="select-form">
    <Select.Root name="pet" required bind:value={selectedPet}>
      <Select.Trigger data-testid="select-trigger">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="select-popup">
            <Select.Item value="cat" data-testid="opt-cat">Cat</Select.Item>
            <Select.Item value="dog" data-testid="opt-dog">Dog</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </form>
{/if}
