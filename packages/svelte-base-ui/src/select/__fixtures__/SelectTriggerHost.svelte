<script lang="ts">
  import { Select } from '../index.js';

  let {
    mode = 'outside',
    onOpenChange = undefined,
  }: {
    mode?:
      | 'outside'
      | 'focus-aligned'
      | 'focus-non-aligned'
      | 'press-release'
      | 'disabled-non-native'
      | 'disabled-focus'
      | 'disabled-toggle'
      | 'placeholder-null'
      | 'placeholder-custom-to-string'
      | 'placeholder-null-item'
      | 'placeholder-with-value'
      | 'placeholder-multiple-default'
      | 'popup-side-right'
      | 'popup-side-aligned'
      | 'open-pressed'
      | 'required';
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
  } = $props();

  const shippingMethods = [
    { id: '', name: 'Default' },
    { id: 'standard', name: 'Standard' },
    { id: 'express', name: 'Express' },
    { id: 'overnight', name: 'Overnight' },
  ];

  const fonts = [{ label: 'Select font', value: null }];
</script>

{#if mode === 'outside'}
  <Select.Trigger />
{:else if mode === 'focus-aligned'}
  <div style="padding-top: 200px; min-height: 600px;">
    <Select.Root defaultOpen defaultValue="a" {onOpenChange}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner" alignItemWithTrigger>
          <Select.Popup>
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'focus-non-aligned'}
  <Select.Root defaultOpen {onOpenChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'press-release'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'disabled-non-native'}
  <Select.Root disabled>
    <Select.Trigger data-testid="trigger" nativeButton={false}>
      {#snippet render(props)}
        <div {...props}>
          <Select.Value />
        </div>
      {/snippet}
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'disabled-focus'}
  <Select.Root defaultValue="b">
    <Select.Trigger data-testid="trigger" disabled>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'disabled-toggle'}
  <Select.Root defaultValue="b" {onOpenChange}>
    <Select.Trigger data-testid="trigger" disabled>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'placeholder-null'}
  <Select.Root value={null}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'placeholder-custom-to-string'}
  <Select.Root
    defaultValue={shippingMethods[0]}
    itemToStringValue={(item) => item.id}
    itemToStringLabel={(item) => item.name}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'placeholder-null-item'}
  <Select.Root items={fonts}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'placeholder-with-value'}
  <Select.Root defaultValue="a">
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'placeholder-multiple-default'}
  <Select.Root multiple defaultValue={['a']}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'popup-side-right'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">Trigger</Select.Trigger>
    <Select.Portal>
      <Select.Positioner side="right" alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="apple">apple</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'popup-side-aligned'}
  <div style="padding-top: 100px; padding-left: 10px;">
    <Select.Root defaultValue="apple">
      <Select.Trigger data-testid="trigger" style="width: 120px; height: 36px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="max-height: none;">
            <Select.Item value="apple">apple</Select.Item>
            <Select.Item value="orange">orange</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'open-pressed'}
  <Select.Root>
    <Select.Trigger />
  </Select.Root>
{:else if mode === 'required'}
  <Select.Root required>
    <Select.Trigger data-testid="trigger" />
  </Select.Root>
{/if}
