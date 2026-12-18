<script lang="ts">
  import { Select } from '../index.js';
  import { Field } from '../../field/index.js';
  import type { SelectPopupState, SelectRootChangeEventDetails } from '../types.js';

  let {
    scenario = 'controlled-remove-single',
    onValueChange,
    onOpenChange,
    onOpenChangeComplete,
    onItemHighlighted,
    onRecordInstant,
    finalFocus,
    portalContainer,
    controlledValue = 'a',
    controlledOptions = ['a', 'b'],
    valueOverrides = undefined as Record<string, string> | undefined,
    hiddenInputProps = {} as Record<string, any>,
    inField = false,
    passInputRef = false,
    indicatorValue = 'a',
    reopenControlledOpen = false,
    onRegisterClose,
    onRegisterSetOpen,
    onDisabledCheck,
    usePreEffectForDisabled = false,
  }: {
    scenario?:
      | 'controlled-remove-single'
      | 'controlled-remove-multiple'
      | 'controlled-multiple-switch'
      | 'controlled-comparator-switch'
      | 'recreated-values-no-comparator'
      | 'selected-index-open'
      | 'selected-index-closed-change'
      | 'selected-index-recreated-objects'
      | 'open-on-value-set-string'
      | 'open-on-value-set-object'
      | 'open-on-value-set-reopen-exit'
      | 'recreated-values-deselect'
      | 'recreated-values-aligned-layout'
      | 'trigger-release'
      | 'data-instant'
      | 'data-instant-controlled'
      | 'data-instant-controlled-exit'
      | 'shift-tab-closing'
      | 'hidden-input'
      | 'enable-trigger-same-flush'
      | 'label-render-custom-id'
      | 'label-render-removed-id'
      | 'group-label-render-custom-id'
      | 'group-label-render-removed-id'
      | 'close-after-declined-open'
      | 'close-after-canceled-open'
      | 'close-before-attach-mount'
      | 'close-before-attach-press'
      | 'drag-select-focus'
      | 'on-item-highlighted'
      | 'final-focus-keyboard'
      | 'indicator-exit-transition';
    onValueChange?: (value: any, details: any) => void;
    onOpenChange?: (open: boolean, details: SelectRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    onItemHighlighted?: (value: any, details: any) => void;
    onRecordInstant?: (state: SelectPopupState) => void;
    finalFocus?: any;
    portalContainer?: HTMLElement | ShadowRoot | null;
    controlledValue?: any;
    controlledOptions?: string[];
    valueOverrides?: Record<string, string> | undefined;
    hiddenInputProps?: Record<string, any>;
    inField?: boolean;
    passInputRef?: boolean;
    indicatorValue?: string;
    reopenControlledOpen?: boolean;
    onRegisterClose?: (close: () => void) => void;
    onRegisterSetOpen?: (setOpen: (next: boolean) => void) => void;
    onDisabledCheck?: (entry: { disabled: boolean; tabIndex: number }) => void;
    usePreEffectForDisabled?: boolean;
  } = $props();

  // State for #5903 scenarios
  let opts5903 = $state(['alice', 'bob', 'carol', 'dave']);
  let singleVal5903 = $state<string | null>('dave');
  let multiVal5903 = $state<string[]>(['dave']);
  let multiFlag5903 = $state(false);
  let switchVal5903 = $state<string | string[]>('alice');
  let switchOpts5903 = $state(['alice', 'bob', 'carol']);

  const aliceObj = { id: 'alice' };
  const bobObj = { id: 'bob' };
  const carolObj = { id: 'carol' };
  let compareById = $state(false);
  let compVal = $state(aliceObj);
  let compOpts = $state([aliceObj, bobObj, carolObj]);

  const createUsers = () => [{ name: 'alice' }, { name: 'bob' }];
  const initialUsers = createUsers();
  let users = $state(initialUsers);
  let selectedUser = $state<{ name: string } | null>(initialUsers[1]!);

  // State for #6462 / #6549
  let openRecreated = $state(false);
  let openSetStrVal = $state('alice');
  let openSetObjVal = $state<{ id: string }>({ id: 'alice' });
  let reopenExitVal = $state('alice');
  let deselectMultiVal = $state([{ id: 'b' }, { id: 'c' }]);
  let alignedMultiVal = $state([{ id: 'opt-30' }]);
  const sixtyOptions = Array.from({ length: 60 }, (_, i) => `opt-${i}`);

  // State for #6117 controlled open
  let ctrlOpen = $state(false);
  $effect.pre(() => {
    ctrlOpen = reopenControlledOpen;
  });
  $effect.pre(() => {
    onRegisterSetOpen?.((next) => {
      ctrlOpen = next;
    });
  });

  // State for #5999 inputRef
  let boundInputRef = $state<HTMLInputElement | null>(null);

  // State for #6465
  let rootDisabled = $state(true);
  let triggerRef6465 = $state<HTMLElement | null>(null);
  $effect.pre(() => {
    if (
      scenario === 'enable-trigger-same-flush' &&
      usePreEffectForDisabled &&
      !rootDisabled &&
      triggerRef6465
    ) {
      const btn = triggerRef6465 as HTMLButtonElement;
      onDisabledCheck?.({ disabled: btn.disabled, tabIndex: btn.tabIndex });
      btn.focus();
    }
  });
  $effect(() => {
    if (
      scenario === 'enable-trigger-same-flush' &&
      !usePreEffectForDisabled &&
      !rootDisabled &&
      triggerRef6465
    ) {
      const btn = triggerRef6465 as HTMLButtonElement;
      onDisabledCheck?.({ disabled: btn.disabled, tabIndex: btn.tabIndex });
      btn.focus();
    }
  });

  // State for #6111 close actions & close-before-attach
  let rootRef = $state<{ close: () => void; unmount: () => void } | null>(null);
  $effect.pre(() => {
    if (rootRef) {
      onRegisterClose?.(() => rootRef?.close());
    }
  });

  let declinedOpen = $state(false);
  let attachMountOpen = $state(true);
  $effect(() => {
    if (scenario === 'close-before-attach-mount') {
      attachMountOpen = false;
    }
  });
  let attachPressOpen = $state(false);
  $effect(() => {
    if (scenario === 'close-before-attach-press' && attachPressOpen) {
      attachPressOpen = false;
    }
  });
</script>

{#if scenario === 'controlled-remove-single'}
  <div>
    <Select.Root
      bind:value={() => singleVal5903, () => {}}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        singleVal5903 = next;
      }}
      bind:open={() => true, () => {}}
      modal={false}
    >
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {#each opts5903 as option (option)}
                <Select.Item value={option}>{option}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button
      type="button"
      onclick={() => {
        opts5903 = ['alice', 'bob'];
        singleVal5903 = 'bob';
      }}
    >
      Update options and value
    </button>
    <output data-testid="value">{JSON.stringify(singleVal5903)}</output>
  </div>
{:else if scenario === 'controlled-remove-multiple'}
  <div>
    <Select.Root
      multiple
      bind:value={() => multiVal5903, () => {}}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        multiVal5903 = next;
      }}
      bind:open={() => true, () => {}}
      modal={false}
    >
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {#each opts5903 as option (option)}
                <Select.Item value={option}>{option}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button
      type="button"
      onclick={() => {
        opts5903 = ['alice', 'bob'];
        multiVal5903 = ['bob'];
      }}
    >
      Update options and value
    </button>
    <output data-testid="value">{JSON.stringify(multiVal5903)}</output>
  </div>
{:else if scenario === 'controlled-multiple-switch'}
  <div>
    <Select.Root
      multiple={multiFlag5903}
      bind:value={() => switchVal5903 as any, () => {}}
      {onValueChange}
      bind:open={() => true, () => {}}
      modal={false}
    >
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each switchOpts5903 as option (option)}
              <Select.Item value={option}>{option}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button
      type="button"
      onclick={() => {
        multiFlag5903 = true;
        switchVal5903 = ['alice'];
        switchOpts5903 = ['alice', 'bob'];
      }}
    >
      Update selection
    </button>
  </div>
{:else if scenario === 'controlled-comparator-switch'}
  <div>
    <Select.Root
      bind:value={() => compVal, () => {}}
      isItemEqualToValue={compareById ? (item, selected) => item.id === selected.id : Object.is}
      {onValueChange}
      bind:open={() => true, () => {}}
      modal={false}
    >
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each compOpts as option (option.id)}
              <Select.Item value={option}>{option.id}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button
      type="button"
      onclick={() => {
        compareById = true;
        compVal = { id: 'bob' };
        compOpts = [aliceObj, bobObj];
      }}
    >
      Update selection
    </button>
  </div>
{:else if scenario === 'recreated-values-no-comparator'}
  <div>
    <Select.Root
      bind:value={() => selectedUser, () => {}}
      onValueChange={(next, details) => {
        selectedUser = next;
        onValueChange?.(next, details);
      }}
      itemToStringLabel={(user: { name: string }) => user.name}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#each users as user (user.name)}
              <Select.Item value={user}>{user.name}</Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button type="button" data-testid="refetch" onclick={() => (users = createUsers())}>
      Refetch
    </button>
  </div>
{:else if scenario === 'selected-index-open'}
  <Select.Root value={controlledValue} open modal={false}>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each controlledOptions as option (option)}
            <Select.Item value={valueOverrides?.[option] ?? option}>{option}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'selected-index-closed-change'}
  <Select.Root value={controlledValue}>
    <Select.Trigger data-testid="trigger">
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
{:else if scenario === 'selected-index-recreated-objects'}
  <Select.Root
    defaultValue={{ id: 'b' }}
    isItemEqualToValue={(item, selected) => item.id === selected.id}
    itemToStringLabel={(item: { id: string }) => item.id}
    open={openRecreated}
    onOpenChange={(next) => (openRecreated = next)}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each ['a', 'b', 'c'] as id (id)}
            <Select.Item value={{ id }}>{id}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'open-on-value-set-string'}
  <Select.Root
    value={openSetStrVal}
    {onValueChange}
    onOpenChange={(nextOpen) => {
      if (nextOpen) {
        openSetStrVal = 'carol';
      }
    }}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each ['alice', 'bob', 'carol'] as id (id)}
            <Select.Item value={id}>{id}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'open-on-value-set-object'}
  <Select.Root
    value={openSetObjVal}
    {onValueChange}
    onOpenChange={(nextOpen) => {
      if (nextOpen) {
        openSetObjVal = { id: 'carol' };
      }
    }}
    isItemEqualToValue={(item, selected) => JSON.stringify(item) === JSON.stringify(selected)}
    itemToStringLabel={(item: { id: string }) => item.id}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each ['alice', 'bob', 'carol'] as id (id)}
            <Select.Item value={{ id }}>{id}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'open-on-value-set-reopen-exit'}
  <Select.Root
    value={reopenExitVal}
    {onValueChange}
    onOpenChange={(nextOpen) => {
      if (nextOpen) {
        reopenExitVal = reopenExitVal === 'carol' ? 'bob' : 'carol';
      }
    }}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value data-testid="value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each ['alice', 'bob', 'carol'] as id (id)}
            <Select.Item value={id}>{id}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'recreated-values-deselect'}
  <Select.Root
    multiple
    bind:value={() => deselectMultiVal, () => {}}
    onValueChange={(next) => (deselectMultiVal = next)}
    isItemEqualToValue={(item, selected) => item.id === selected.id}
    itemToStringLabel={(item: { id: string }) => item.id}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          {#each ['a', 'b', 'c'] as id (id)}
            <Select.Item value={{ id }}>{id}</Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'recreated-values-aligned-layout'}
  <div style="padding-top: 120px; padding-left: 32px;">
    <Select.Root
      multiple
      bind:value={() => alignedMultiVal, () => {}}
      onValueChange={(next) => (alignedMultiVal = next)}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
      itemToStringLabel={(item: { id: string }) => item.id}
    >
      <Select.Trigger data-testid="trigger" style="width: 160px; height: 36px;">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup style="max-height: none; min-height: 100px;">
            {#each sixtyOptions as id (id)}
              <Select.Item value={{ id }}>
                <Select.ItemText>{id}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </div>
{:else if scenario === 'trigger-release'}
  <Select.Root {onOpenChange}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal container={portalContainer}>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'data-instant'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="positioner" alignItemWithTrigger={false}>
        <Select.Popup
          data-testid="popup"
          class={(state) => {
            onRecordInstant?.(state);
            return '';
          }}
        >
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'data-instant-controlled'}
  <button type="button" onclick={() => (ctrlOpen = true)}>Open externally</button>
  <Select.Root
    bind:open={() => ctrlOpen, () => {}}
    onOpenChange={(next) => {
      ctrlOpen = next;
    }}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup data-testid="popup">
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'data-instant-controlled-exit'}
  <Select.Root
    bind:open={() => ctrlOpen, () => {}}
    onOpenChange={(next) => {
      ctrlOpen = next;
    }}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false}>
        <Select.Popup data-testid="popup" class="select-controlled-exit">
          <Select.Item value="a">a</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'shift-tab-closing'}
  <div>
    <button type="button" data-testid="before">Before</button>
    <Select.Root defaultValue="a">
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup" class="popup-exit">
            <Select.Item value="a">a</Select.Item>
            <Select.Item value="b">b</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <button type="button" data-testid="after">After</button>
  </div>
{:else if scenario === 'hidden-input'}
  {#if inField}
    <Field.Root>
      <Select.Root {...hiddenInputProps}>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
      </Select.Root>
    </Field.Root>
  {:else if passInputRef}
    <Select.Root bind:inputRef={boundInputRef} {...hiddenInputProps}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
    </Select.Root>
  {:else}
    <Select.Root {...hiddenInputProps}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
    </Select.Root>
  {/if}
{:else if scenario === 'enable-trigger-same-flush'}
  <button type="button" onclick={() => (rootDisabled = false)}>enable</button>
  <Select.Root disabled={rootDisabled}>
    <Select.Trigger bind:ref={triggerRef6465}>
      <Select.Value />
    </Select.Trigger>
  </Select.Root>
{:else if scenario === 'label-render-custom-id'}
  <Select.Root>
    <Select.Label>
      {#snippet render(props)}
        <div {...props} id="custom">Fruit</div>
      {/snippet}
    </Select.Label>
    <Select.Trigger />
  </Select.Root>
{:else if scenario === 'label-render-removed-id'}
  <Select.Root>
    <Select.Label>
      {#snippet render(props)}
        <div {...props} id={undefined}>Fruit</div>
      {/snippet}
    </Select.Label>
    <Select.Trigger />
  </Select.Root>
{:else if scenario === 'group-label-render-custom-id'}
  <Select.Root open>
    <Select.Group>
      <Select.GroupLabel>
        {#snippet render(props)}
          <div {...props} id="custom">Fruits</div>
        {/snippet}
      </Select.GroupLabel>
    </Select.Group>
  </Select.Root>
{:else if scenario === 'group-label-render-removed-id'}
  <Select.Root open>
    <Select.Group>
      <Select.GroupLabel>
        {#snippet render(props)}
          <div {...props} id={undefined}>Fruits</div>
        {/snippet}
      </Select.GroupLabel>
    </Select.Group>
  </Select.Root>
{:else if scenario === 'close-after-declined-open'}
  <Select.Root
    bind:this={rootRef}
    bind:open={() => declinedOpen, () => {}}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (!nextOpen) {
        declinedOpen = false;
      }
    }}
  >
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
{:else if scenario === 'close-after-canceled-open'}
  <Select.Root
    bind:this={rootRef}
    bind:open={() => declinedOpen, () => {}}
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (nextOpen) {
        details.cancel();
      } else {
        declinedOpen = false;
      }
    }}
  >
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
{:else if scenario === 'close-before-attach-mount'}
  <Select.Root
    bind:open={() => attachMountOpen, () => {}}
    onOpenChange={(next) => (attachMountOpen = next)}
    {onOpenChangeComplete}
  >
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'close-before-attach-press'}
  <Select.Root
    bind:open={() => attachPressOpen, () => {}}
    onOpenChange={(next) => (attachPressOpen = next)}
    {onOpenChangeComplete}
  >
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'drag-select-focus'}
  <Select.Root multiple highlightItemOnHover={false}>
    <Select.Trigger data-testid="trigger">
      <Select.Value>
        {#snippet children(value: string[])}
          {value.length ? value.join(', ') : 'Select items'}
        {/snippet}
      </Select.Value>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="one">one</Select.Item>
          <Select.Item value="two">two</Select.Item>
          <Select.Item value="three">three</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'on-item-highlighted'}
  <Select.Root {onItemHighlighted}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="apple">Apple</Select.Item>
          <Select.Item value="banana">Banana</Select.Item>
          <Select.Item value="cherry">Cherry</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'final-focus-keyboard'}
  <Select.Root>
    <Select.Trigger data-testid="trigger">Open</Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup {finalFocus}>
          <Select.Item value="a">a</Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'indicator-exit-transition'}
  <Select.Root value={indicatorValue} open>
    <Select.Trigger>
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Item value="a">
            a
            <Select.ItemIndicator data-testid="indicator" keepMounted />
          </Select.Item>
          <Select.Item value="b">b</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/if}
