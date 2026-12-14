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
    mode?: 'menu-tab' | 'context-dismiss' | 'nav-tab' | 'slider-focus' | 'number-type' | 'select-required';
  } = $props();

  let sliderVal = $state<number>(50);
  let selectedPet = $state<string | null>(null);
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
