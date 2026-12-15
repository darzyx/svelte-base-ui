<script lang="ts">
  import { Switch } from 'svelte-base-ui/switch';
  import { Tabs } from 'svelte-base-ui/tabs';
  import { Accordion } from 'svelte-base-ui/accordion';
  import { Slider } from 'svelte-base-ui/slider';
  import { NumberField } from 'svelte-base-ui/number-field';
  import { OTPField } from 'svelte-base-ui/otp-field';
  import { Dialog } from 'svelte-base-ui/dialog';
  import { Popover } from 'svelte-base-ui/popover';
  import { Menu } from 'svelte-base-ui/menu';
  import { Select } from 'svelte-base-ui/select';
  import { Combobox } from 'svelte-base-ui/combobox';
  import { Autocomplete } from 'svelte-base-ui/autocomplete';

  let notifications = $state(true);
  let activeTab = $state('inputs');
  let volume = $state<number | number[]>(60);
  let quantity = $state<number | null>(3);
  let otp = $state('');
  let dialogOpen = $state(false);
  let popoverOpen = $state(false);
  let fruit = $state<string | null>('apple');
  let comboValue = $state<string | null>(null);
  let query = $state('');

  const frameworks = ['Svelte 5', 'SvelteKit', 'TypeScript', 'Playwright', 'Floating UI'];
</script>

<main class="page">
  <header>
    <h1>svelte-base-ui Playground</h1>
    <p>
      Interactive showcase of unstyled, accessible Svelte 5 components ported from MUI Base UI
      v1.9.0.
    </p>
  </header>

  <Tabs.Root bind:value={activeTab}>
    <Tabs.List class="tabs-list">
      <Tabs.Tab value="inputs" class="tab">Inputs &amp; Controls</Tabs.Tab>
      <Tabs.Tab value="overlays" class="tab">Overlays &amp; Menus</Tabs.Tab>
      <Tabs.Tab value="selection" class="tab">Select &amp; Search</Tabs.Tab>
    </Tabs.List>

    <Tabs.Panel value="inputs" class="panel">
      <section class="card">
        <h2>Switch ({notifications ? 'ON' : 'OFF'})</h2>
        <label class="row">
          <Switch.Root bind:checked={notifications} class="switch">
            <Switch.Thumb class="switch-thumb" />
          </Switch.Root>
          <span>Enable notifications</span>
        </label>
      </section>

      <section class="card">
        <h2>Slider ({volume})</h2>
        <Slider.Root bind:value={volume} min={0} max={100} class="slider">
          <Slider.Control class="slider-control">
            <Slider.Track class="slider-track">
              <Slider.Indicator class="slider-indicator" />
              <Slider.Thumb class="slider-thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      </section>

      <section class="card">
        <h2>NumberField ({quantity ?? 'empty'})</h2>
        <NumberField.Root bind:value={quantity} min={0} max={20}>
          <NumberField.Group class="row">
            <NumberField.Decrement class="btn">−</NumberField.Decrement>
            <NumberField.Input class="input" />
            <NumberField.Increment class="btn">+</NumberField.Increment>
          </NumberField.Group>
        </NumberField.Root>
      </section>

      <section class="card">
        <h2>OTPField ({otp || 'empty'})</h2>
        <OTPField.Root bind:value={otp} length={4} class="row">
          <OTPField.Input class="otp-box" />
          <OTPField.Input class="otp-box" />
          <OTPField.Separator>-</OTPField.Separator>
          <OTPField.Input class="otp-box" />
          <OTPField.Input class="otp-box" />
        </OTPField.Root>
      </section>

      <section class="card">
        <h2>Accordion</h2>
        <Accordion.Root defaultValue={['item-1']}>
          <Accordion.Item value="item-1">
            <Accordion.Header>
              <Accordion.Trigger class="btn">What is svelte-base-ui?</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>
              An idiomatic Svelte 5 port of MUI Base UI v1.9.0 with full accessibility and
              cross-browser parity.
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion.Root>
      </section>
    </Tabs.Panel>

    <Tabs.Panel value="overlays" class="panel">
      <section class="card row">
        <Dialog.Root bind:open={dialogOpen}>
          <Dialog.Trigger class="btn">Open Dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop class="backdrop" />
            <Dialog.Popup class="popup dialog">
              <Dialog.Title>Welcome</Dialog.Title>
              <Dialog.Description>Focus is trapped and Escape closes cleanly.</Dialog.Description>
              <Dialog.Close class="btn">Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>

        <Popover.Root bind:open={popoverOpen}>
          <Popover.Trigger class="btn">Toggle Popover</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8}>
              <Popover.Popup class="popup">
                <Popover.Title>Notifications</Popover.Title>
                <Popover.Description>You are all caught up.</Popover.Description>
                <Popover.Close class="btn">Dismiss</Popover.Close>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>

        <Menu.Root>
          <Menu.Trigger class="btn">Actions Menu ▾</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={6}>
              <Menu.Popup class="popup menu">
                <Menu.Item class="option">Cut</Menu.Item>
                <Menu.Item class="option">Copy</Menu.Item>
                <Menu.Item class="option">Paste</Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </section>
    </Tabs.Panel>

    <Tabs.Panel value="selection" class="panel">
      <section class="card">
        <h2>Select ({fruit ?? 'none'})</h2>
        <Select.Root
          bind:value={fruit}
          items={{ apple: 'Apple', banana: 'Banana', cherry: 'Cherry' }}
        >
          <Select.Trigger class="btn">
            <Select.Value placeholder="Choose fruit…" />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner sideOffset={6}>
              <Select.Popup class="popup menu">
                <Select.List>
                  <Select.Item value="apple" class="option">
                    <Select.ItemText>Apple</Select.ItemText>
                  </Select.Item>
                  <Select.Item value="banana" class="option">
                    <Select.ItemText>Banana</Select.ItemText>
                  </Select.Item>
                  <Select.Item value="cherry" class="option">
                    <Select.ItemText>Cherry</Select.ItemText>
                  </Select.Item>
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </section>

      <section class="card">
        <h2>Combobox ({comboValue ?? 'none'})</h2>
        <Combobox.Root items={frameworks} bind:value={comboValue}>
          <Combobox.InputGroup class="row">
            <Combobox.Input class="input" placeholder="Filter frameworks…" />
            <Combobox.Clear class="btn" />
          </Combobox.InputGroup>
          <Combobox.Portal>
            <Combobox.Positioner sideOffset={6}>
              <Combobox.Popup class="popup menu">
                <Combobox.Empty class="option">No matches</Combobox.Empty>
                <Combobox.List>
                  {#snippet item(entry)}
                    <Combobox.Item value={entry} class="option">{entry}</Combobox.Item>
                  {/snippet}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      </section>

      <section class="card">
        <h2>Autocomplete ({query || 'empty'})</h2>
        <Autocomplete.Root items={frameworks} bind:value={query}>
          <Autocomplete.Input class="input" placeholder="Search or type freely…" />
          <Autocomplete.Portal>
            <Autocomplete.Positioner sideOffset={6}>
              <Autocomplete.Popup class="popup menu">
                <Autocomplete.List>
                  {#snippet item(entry)}
                    <Autocomplete.Item value={entry} class="option">{entry}</Autocomplete.Item>
                  {/snippet}
                </Autocomplete.List>
              </Autocomplete.Popup>
            </Autocomplete.Positioner>
          </Autocomplete.Portal>
        </Autocomplete.Root>
      </section>
    </Tabs.Panel>
  </Tabs.Root>
</main>

<style>
  .page {
    font-family:
      system-ui,
      -apple-system,
      sans-serif;
    max-width: 760px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
    color: #0f172a;
  }
  :global(.tabs-list) {
    display: flex;
    gap: 0.5rem;
    border-bottom: 1px solid #e2e8f0;
    margin-bottom: 1.5rem;
  }
  :global(.tab) {
    padding: 0.5rem 0.9rem;
    border: none;
    background: transparent;
    cursor: pointer;
    border-bottom: 2px solid transparent;
  }
  :global(.tab[data-active]) {
    border-bottom-color: #2563eb;
    font-weight: 600;
  }
  :global(.panel) {
    display: grid;
    gap: 1.25rem;
  }
  .card {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1rem 1.25rem;
  }
  .card h2 {
    margin: 0 0 0.75rem;
    font-size: 1rem;
  }
  .row {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }
  :global(.btn) {
    padding: 0.45rem 0.8rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
  }
  :global(.input) {
    padding: 0.45rem 0.65rem;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
  }
  :global(.otp-box) {
    width: 2.2rem;
    height: 2.4rem;
    text-align: center;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    font-size: 1.1rem;
  }
  :global(.switch) {
    display: inline-flex;
    width: 44px;
    height: 24px;
    border-radius: 999px;
    background: #cbd5e1;
    padding: 2px;
    cursor: pointer;
    transition: background 150ms;
  }
  :global(.switch[data-checked]) {
    background: #2563eb;
  }
  :global(.switch-thumb) {
    display: block;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: white;
    transition: transform 150ms;
  }
  :global(.switch[data-checked] .switch-thumb) {
    transform: translateX(20px);
  }
  :global(.slider-control) {
    display: flex;
    align-items: center;
    width: 240px;
    height: 24px;
  }
  :global(.slider-track) {
    position: relative;
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: #e2e8f0;
  }
  :global(.slider-indicator) {
    position: absolute;
    height: 100%;
    border-radius: 999px;
    background: #2563eb;
  }
  :global(.slider-thumb) {
    position: absolute;
    top: 50%;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #fff;
    border: 2px solid #2563eb;
    transform: translate(-50%, -50%);
  }
  :global(.backdrop) {
    position: fixed;
    inset: 0;
    background: rgb(15 23 42 / 0.35);
  }
  :global(.popup) {
    background: #fff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 0.75rem;
    box-shadow: 0 12px 30px rgb(0 0 0 / 0.14);
  }
  :global(.dialog) {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 300px;
  }
  :global(.menu) {
    display: flex;
    flex-direction: column;
    min-width: 180px;
    padding: 0.25rem;
  }
  :global(.option) {
    padding: 0.4rem 0.6rem;
    border-radius: 4px;
    cursor: pointer;
  }
  :global(.option[data-highlighted]) {
    background: #eff6ff;
    color: #1d4ed8;
  }
</style>
