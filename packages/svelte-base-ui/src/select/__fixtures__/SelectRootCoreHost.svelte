<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Select } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';
  import { FloatingPortal } from '../../floating/index.js';

  let {
    mode = 'separator',
    open: openProp = undefined,
    defaultOpen = false,
    value: valueProp = undefined,
    defaultValue: _defaultValue = undefined,
    lockedValue = false,
    deferredOpenClose = false,
    reopenOnComplete = false,
    onOpenChange = undefined,
    onOpenChangeComplete = undefined,
    onValueChange = undefined,
    onActionsReady = undefined,
    onListNode = undefined,
    lockState = undefined,
    withField = false,
    modal = true,
    disabled: _disabledProp = false,
    readOnly: _readOnly = false,
    validate = undefined,
    isItemEqualToValue = undefined,
    id: idProp = undefined,
    name: nameProp = undefined,
  }: {
    mode?:
      | 'separator'
      | 'manual-unmount'
      | 'default-value'
      | 'value'
      | 'value-initial-open'
      | 'item-to-string-value'
      | 'item-to-string-value-multiple'
      | 'item-to-string-value-multiple-strict'
      | 'item-to-string-label'
      | 'item-to-string-label-open'
      | 'on-value-change-controlled'
      | 'on-value-change-uncontrolled'
      | 'default-open'
      | 'portalled-inside-popup'
      | 'autofill-basic'
      | 'autofill-multiple'
      | 'autofill-no-match'
      | 'autofill-focus-redirect'
      | 'autofill-autocomplete'
      | 'autofill-object'
      | 'autofill-primitive-case'
      | 'autofill-value-before-label'
      | 'autofill-null-label-earlier'
      | 'autofill-field-dirty'
      | 'autofill-canceled'
      | 'dirty-multiple-return'
      | 'dirty-multiple-object-equality'
      | 'empty-multiple-equality'
      | 'dirty-multiple-order'
      | 'autofill-locked'
      | 'forced-open-locked'
      | 'modal'
      | 'actions-unmount'
      | 'actions-scroll-arrows'
      | 'actions-tab-out'
      | 'scroll-arrows-fractional'
      | 'disabled'
      | 'disabled-toggle'
      | 'readonly-basic'
      | 'readonly-popup'
      | 'readonly-list'
      | 'readonly-typeahead'
      | 'id-test'
      | 'field-parent-id'
      | 'field-parent-disabled'
      | 'field-parent-name'
      | 'null-reset'
      | 'no-force-mount';
    open?: boolean | undefined;
    defaultOpen?: boolean;
    value?: any;
    defaultValue?: any;
    lockedValue?: boolean;
    deferredOpenClose?: boolean;
    reopenOnComplete?: boolean;
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    onOpenChangeComplete?: ((open: boolean) => void) | undefined;
    onValueChange?: ((value: any, details: any) => void) | undefined;
    onActionsReady?: ((actions: { close: () => void; unmount: () => void }) => void) | undefined;
    onListNode?: ((node: HTMLElement) => void) | undefined;
    lockState?: 'disabled' | 'readOnly' | undefined;
    withField?: boolean;
    modal?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    validate?: ((value: unknown) => any) | undefined;
    isItemEqualToValue?: ((a: any, b: any) => boolean) | undefined;
    id?: string | undefined;
    name?: string | undefined;
  } = $props();

  let internalOpen = $state(false);
  let initializedOpen = false;
  $effect.pre(() => {
    if (!initializedOpen) {
      initializedOpen = true;
      internalOpen = openProp !== undefined ? openProp : defaultOpen;
    } else if (openProp !== undefined) {
      internalOpen = openProp;
    }
  });

  let rootInstance = $state<{ close: () => void; unmount: () => void } | undefined>(undefined);
  $effect.pre(() => {
    if (rootInstance) {
      onActionsReady?.(rootInstance);
    }
  });

  let shouldReopenOnComplete = $state(false);
  let initReopen = false;
  $effect.pre(() => {
    if (!initReopen) {
      initReopen = true;
      shouldReopenOnComplete = reopenOnComplete;
    }
  });

  let controlledVal = $state<string | null>('');
  let toggleDisabled = $state(true);
  let nullResetVal = $state<string | null>(null);
  let progWithItems = $state<string | null>(null);
  let progWithoutItems = $state<string | null>(null);

  const countries = [
    { country: 'United States', code: 'US' },
    { country: 'Canada', code: 'CA' },
    { country: 'Australia', code: 'AU' },
  ];

  const twoCountries = countries.slice(0, 2);

  const objectItems = [
    { value: 'a', label: 'a' },
    { value: 'b', label: 'b' },
  ];

  const listAttach: Attachment<HTMLElement> = (node) => {
    onListNode?.(node);
  };
</script>

{#if mode === 'separator'}
  <Select.Separator orientation="vertical" />
{:else if mode === 'manual-unmount'}
  <Select.Root
    bind:this={rootInstance}
    bind:open={() => internalOpen, () => {}}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (!details.isCanceled) {
        if (deferredOpenClose) {
          queueMicrotask(() => {
            internalOpen = nextOpen;
          });
        } else {
          internalOpen = nextOpen;
        }
      }
    }}
    onOpenChangeComplete={(nextOpen) => {
      onOpenChangeComplete?.(nextOpen);
      if (!nextOpen && shouldReopenOnComplete) {
        shouldReopenOnComplete = false;
        internalOpen = true;
      }
    }}
  >
    <Select.Trigger />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'default-value'}
  <Select.Root defaultValue="b">
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'value'}
  {#if lockedValue}
    <Select.Root bind:value={() => valueProp, () => {}} {onValueChange}>
      <Select.Trigger data-testid="trigger">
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
  {:else}
    <Select.Root value={valueProp} {onValueChange}>
      <Select.Trigger data-testid="trigger">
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
  {/if}
{:else if mode === 'value-initial-open'}
  <Select.Root defaultOpen value="b">
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'item-to-string-value'}
  <Select.Root
    name="country"
    defaultValue={countries[0]}
    itemToStringLabel={(item) => item.country}
    itemToStringValue={(item) => item.code}
  >
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each countries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item-to-string-value-multiple'}
  <Select.Root
    name="countries"
    multiple
    defaultValue={[countries[0], countries[1]]}
    itemToStringLabel={(item) => item.country}
    itemToStringValue={(item) => item.code}
  >
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each countries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item-to-string-value-multiple-strict'}
  <Select.Root
    name="countries"
    multiple
    defaultValue={[twoCountries[0], twoCountries[1]]}
    itemToStringValue={(item) => item.code.toUpperCase()}
  >
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each twoCountries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item-to-string-label'}
  <Select.Root
    defaultValue={countries[1]}
    itemToStringLabel={(item) => item.country}
    itemToStringValue={(item) => item.code}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each countries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'item-to-string-label-open'}
  <Select.Root
    defaultOpen
    itemToStringLabel={(item: any) => item.country}
    itemToStringValue={(item: any) => item.code}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each countries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'on-value-change-controlled'}
  <Select.Root
    bind:value={controlledVal}
    onValueChange={(newValue, details) => {
      onValueChange?.(newValue, details);
    }}
  >
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'on-value-change-uncontrolled'}
  <Select.Root {onValueChange}>
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'default-open'}
  <Select.Root defaultOpen {onValueChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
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
{:else if mode === 'portalled-inside-popup'}
  <Select.Root defaultOpen>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.List>
            <Select.Item value="apple">Apple</Select.Item>
          </Select.List>
          <FloatingPortal>
            <div>Portalled content</div>
          </FloatingPortal>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'autofill-basic'}
  <Select.Root name="select">
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'autofill-multiple'}
  <Select.Root multiple name="select" {onValueChange}>
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'autofill-no-match'}
  <Select.Root name="select" defaultValue="a" {onValueChange}>
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'autofill-focus-redirect'}
  <Select.Root name="select">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'autofill-autocomplete'}
  <Select.Root name="country" autoComplete="country">
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'autofill-object'}
  <Select.Root
    name="country"
    itemToStringLabel={(item: any) => item.country}
    itemToStringValue={(item: any) => item.code}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each twoCountries as it (it.code)}
            <Select.Item value={it}>{it.country}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'autofill-primitive-case'}
  <Select.Root name="country">
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'autofill-value-before-label'}
  <Select.Root name="country">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="CA">US</Select.Item>
          <Select.Item value="US">United States</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'autofill-null-label-earlier'}
  <Select.Root name="country">
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="US"></Select.Item>
          <Select.Item value="CA">Canada</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'autofill-field-dirty'}
  <Field.Root validationMode="onChange" {validate}>
    <Select.Root name="country">
      <Select.Trigger data-testid="trigger">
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
  </Field.Root>
{:else if mode === 'autofill-canceled'}
  <Form errors={{ country: 'server error' }}>
    <Field.Root name="country">
      <Select.Root
        onValueChange={(_value, eventDetails) => {
          eventDetails.cancel();
        }}
      >
        <Select.Trigger data-testid="trigger">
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
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if mode === 'dirty-multiple-return'}
  <Field.Root>
    <Select.Root multiple defaultOpen defaultValue={['a']}>
      <Select.Trigger data-testid="trigger">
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
  </Field.Root>
{:else if mode === 'dirty-multiple-object-equality'}
  <Field.Root>
    <Select.Root
      multiple
      defaultOpen
      defaultValue={[{ value: 'a', label: 'a' }]}
      isItemEqualToValue={(
        a: { value: string; label: string },
        b: { value: string; label: string },
      ) => a.value === b.value}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value={objectItems[0]}>a</Select.Item>
            <Select.Item value={objectItems[1]}>b</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Field.Root>
{:else if mode === 'empty-multiple-equality'}
  <Select.Root multiple defaultOpen defaultValue={[]} {isItemEqualToValue}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value={objectItems[0]}>a</Select.Item>
          <Select.Item value={objectItems[1]}>b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'dirty-multiple-order'}
  <Field.Root>
    <Select.Root multiple defaultOpen defaultValue={['a', 'b']}>
      <Select.Trigger data-testid="trigger">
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
  </Field.Root>
{:else if mode === 'autofill-locked'}
  {#if withField}
    <Form errors={{ select: 'test' }}>
      <Field.Root name="select">
        <Select.Root
          readOnly={lockState === 'readOnly'}
          disabled={lockState === 'disabled'}
          {onValueChange}
        >
          <Select.Trigger data-testid="trigger">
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
        <Field.Error data-testid="error" />
      </Field.Root>
    </Form>
  {:else}
    <Select.Root
      name="select"
      readOnly={lockState === 'readOnly'}
      disabled={lockState === 'disabled'}
      {onValueChange}
    >
      <Select.Trigger data-testid="trigger">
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
  {/if}
{:else if mode === 'forced-open-locked'}
  <Select.Root
    bind:open={() => true, () => {}}
    {onValueChange}
    disabled={lockState === 'disabled'}
    readOnly={lockState === 'readOnly'}
  >
    <Select.Trigger data-testid="trigger">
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
{:else if mode === 'modal'}
  <div>
    <Select.Root {modal}>
      <Select.Trigger data-testid="trigger">Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup>
            <Select.Item>1</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button>Outside</button>
  </div>
{:else if mode === 'actions-unmount'}
  <Select.Root
    bind:this={rootInstance}
    onOpenChange={(_, details) => details.preventUnmountOnClose()}
  >
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item>1</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'actions-scroll-arrows'}
  <Select.Root
    bind:this={rootInstance}
    onOpenChange={(_, details) => details.preventUnmountOnClose()}
  >
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.ScrollUpArrow keepMounted />
          <Select.List>
            {#snippet render(props)}
              <div {@attach listAttach} {...props}>
                <Select.Item value="one">One</Select.Item>
                <Select.Item value="two">Two</Select.Item>
              </div>
            {/snippet}
          </Select.List>
          <Select.ScrollDownArrow keepMounted />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'actions-tab-out'}
  <div>
    <input />
    <Select.Root
      defaultValue="1"
      modal={false}
      bind:this={rootInstance}
      onOpenChange={(_, details) => details.preventUnmountOnClose()}
    >
      <Select.Trigger>Open</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">1</Select.Item>
            <Select.Item value="2">2</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <input data-testid="after" />
  </div>
{:else if mode === 'scroll-arrows-fractional'}
  <Select.Root bind:open={() => true, () => {}}>
    <Select.Trigger>Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.ScrollUpArrow keepMounted />
          <Select.List>
            {#snippet render(props)}
              <div {@attach listAttach} {...props}>
                <Select.Item value="one">One</Select.Item>
                <Select.Item value="two">Two</Select.Item>
                <Select.Item value="three">Three</Select.Item>
              </div>
            {/snippet}
          </Select.List>
          <Select.ScrollDownArrow keepMounted />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'disabled'}
  <Select.Root defaultValue="b" {onOpenChange} disabled>
    <Select.Trigger>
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
  <button onclick={() => (toggleDisabled = !toggleDisabled)}>toggle</button>
  <Select.Root defaultValue="b" {onOpenChange} disabled={toggleDisabled}>
    <Select.Trigger>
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
{:else if mode === 'readonly-basic'}
  <Select.Root defaultValue="b" readOnly>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
  </Select.Root>
{:else if mode === 'readonly-popup'}
  <Select.Root {onOpenChange} {onValueChange} readOnly>
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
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
{:else if mode === 'readonly-list'}
  <Select.Root readOnly>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.List>
            <Select.Item value="a">a</Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'readonly-typeahead'}
  <Select.Root {onValueChange} readOnly>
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
{:else if mode === 'id-test'}
  <Select.Root id={idProp} name={nameProp}>
    <Select.Trigger>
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
{:else if mode === 'field-parent-id'}
  <Field.Root>
    <Field.Label data-testid="label">Label</Field.Label>
    <Select.Root id="test-id">
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
    </Select.Root>
  </Field.Root>
{:else if mode === 'field-parent-disabled'}
  <Field.Root disabled>
    <Select.Root>
      <Select.Trigger data-testid="trigger">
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
  </Field.Root>
{:else if mode === 'field-parent-name'}
  <Field.Root name="field-select">
    <Select.Root>
      <Select.Trigger data-testid="trigger">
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
  </Field.Root>
{:else if mode === 'null-reset'}
  <div>
    <button onclick={() => (nullResetVal = '1')}>1</button>
    <button onclick={() => (nullResetVal = '2')}>2</button>
    <button onclick={() => (nullResetVal = null)}>null</button>
    <Select.Root bind:value={nullResetVal}>
      <Select.Trigger data-testid="trigger">
        <Select.Value data-testid="value">
          {#snippet children(val)}{val ?? 'initial'}{/snippet}
        </Select.Value>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="1">1</Select.Item>
            <Select.Item value="2">2</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if mode === 'no-force-mount'}
  <div>
    <button
      type="button"
      onclick={() => {
        progWithItems = 'b';
        progWithoutItems = 'b';
      }}
    >
      set
    </button>
    <Select.Root items={{ a: 'Apple', b: 'Banana' }} bind:value={progWithItems}>
      <Select.Trigger>
        <Select.Value data-testid="items-value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="a">Apple</Select.Item>
            <Select.Item value="b">Banana</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <Select.Root bind:value={progWithoutItems}>
      <Select.Trigger>
        <Select.Value data-testid="plain-value" />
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
  </div>
{/if}
