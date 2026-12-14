<script lang="ts">
  import { Accordion } from '../../index.js';
  import type {
    AccordionItemChangeEventDetails,
    AccordionRootChangeEventDetails,
    AccordionValue,
  } from '../../types.js';

  const PANEL_CONTENT_1 = 'Panel contents 1';
  const PANEL_CONTENT_2 = 'Panel contents 2';

  interface Props {
    scenario:
      | 'warn-hidden-until-found'
      | 'aria-default'
      | 'aria-manual-panel-id'
      | 'aria-manual-trigger-id'
      | 'aria-update-trigger-id'
      | 'aria-remove-trigger-id'
      | 'aria-unmount-parts'
      | 'uncontrolled-open'
      | 'uncontrolled-custom-value'
      | 'controlled-open'
      | 'controlled-custom-value'
      | 'disabled-whole'
      | 'disabled-one'
      | 'disabled-no-toggle'
      | 'mouseup-prevent'
      | 'keyboard-toggle'
      | 'keyboard-timing'
      | 'cancel-item-open-uncontrolled'
      | 'cancel-root-open-uncontrolled'
      | 'cancel-root-close-uncontrolled'
      | 'cancel-item-open-controlled'
      | 'cancel-root-open-controlled'
      | 'cancel-root-open-multiple'
      | 'cancel-root-close-multiple'
      | 'array-item-value'
      | 'multiple-true'
      | 'multiple-false'
      | 'on-value-change-default'
      | 'on-value-change-custom'
      | 'on-value-change-single';
    parts?: 'both' | 'trigger' | 'panel';
    value?: AccordionValue<any>;
    disabledPart?: 'root' | 'item';
    isNativeButton?: boolean;
    itemValue?: any;
    onValueChange?: (value: AccordionValue<any>, details: AccordionRootChangeEventDetails) => void;
    onOpenChange?: (open: boolean, details: AccordionItemChangeEventDetails) => void;
  }

  let {
    scenario,
    parts = 'both',
    value,
    disabledPart = 'root',
    isNativeButton = true,
    itemValue,
    onValueChange,
    onOpenChange,
  }: Props = $props();

  let dynamicTriggerId = $state<string | undefined>(undefined);
  let removableTriggerId = $state<string | undefined>('custom-trigger-id');
  let controlledCancelValue = $state<AccordionValue<number>>([]);
</script>

{#if scenario === 'warn-hidden-until-found'}
  <Accordion.Root hiddenUntilFound keepMounted={false}>
    <Accordion.Item>
      <Accordion.Panel>Panel</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-default'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-manual-panel-id'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel id="custom-panel-id">{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-manual-trigger-id'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger id="custom-trigger-id">Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-update-trigger-id'}
  <button type="button" onclick={() => (dynamicTriggerId = 'custom-trigger-id-1')}>Set id 1</button>
  <button type="button" onclick={() => (dynamicTriggerId = 'custom-trigger-id-2')}>Set id 2</button>
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger id={dynamicTriggerId}>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-remove-trigger-id'}
  <button type="button" onclick={() => (removableTriggerId = undefined)}>Remove id</button>
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger id={removableTriggerId}>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'aria-unmount-parts'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        {#if parts !== 'panel'}
          <Accordion.Trigger>Trigger 1</Accordion.Trigger>
        {/if}
      </Accordion.Header>
      {#if parts !== 'trigger'}
        <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
      {/if}
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'uncontrolled-open'}
  <Accordion.Root>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'uncontrolled-custom-value'}
  <Accordion.Root defaultValue={['first']}>
    <Accordion.Item value="first">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="second">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'controlled-open'}
  <Accordion.Root {value}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'controlled-custom-value'}
  <Accordion.Root value={['one']}>
    <Accordion.Item value="one">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="second">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'disabled-whole'}
  <Accordion.Root defaultValue={[0]} disabled>
    <Accordion.Item data-testid="item1" value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item data-testid="item2" value={1}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'disabled-one'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item data-testid="item1" value={0} disabled>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item data-testid="item2" value={1}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'disabled-no-toggle'}
  <Accordion.Root disabled={disabledPart === 'root'} {onValueChange}>
    <Accordion.Item value={0} disabled={disabledPart === 'item'} {onOpenChange}>
      <Accordion.Header>
        <Accordion.Trigger disabled={false}>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value={1} {onOpenChange}>
      <Accordion.Header>
        <Accordion.Trigger disabled={false}>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'mouseup-prevent'}
  <Accordion.Root>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger onmouseup={(event) => event.preventBaseUIHandler()}>
          Trigger 1
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'keyboard-toggle' || scenario === 'keyboard-timing'}
  <Accordion.Root>
    <Accordion.Item {onOpenChange}>
      <Accordion.Header>
        {#if isNativeButton}
          <Accordion.Trigger nativeButton={true}>Trigger 1</Accordion.Trigger>
        {:else}
          <Accordion.Trigger nativeButton={false}>
            {#snippet render(props)}
              <span {...props}>Trigger 1</span>
            {/snippet}
          </Accordion.Trigger>
        {/if}
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-item-open-uncontrolled'}
  <Accordion.Root {onValueChange}>
    <Accordion.Item
      value={0}
      onOpenChange={(nextOpen, eventDetails) => {
        if (nextOpen) {
          eventDetails.cancel();
        }
      }}
    >
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-root-open-uncontrolled'}
  <Accordion.Root {onValueChange}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-root-close-uncontrolled'}
  <Accordion.Root defaultValue={[0]} {onValueChange}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-item-open-controlled'}
  <Accordion.Root value={[]} {onValueChange}>
    <Accordion.Item
      value={0}
      onOpenChange={(nextOpen, eventDetails) => {
        if (nextOpen) {
          eventDetails.cancel();
        }
      }}
    >
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-root-open-controlled'}
  <Accordion.Root
    value={controlledCancelValue}
    onValueChange={(nextValue, eventDetails) => {
      onValueChange?.(nextValue, eventDetails);
      eventDetails.cancel();
      if (!eventDetails.isCanceled) {
        controlledCancelValue = nextValue;
      }
    }}
  >
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-root-open-multiple'}
  <Accordion.Root multiple {onValueChange}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'cancel-root-close-multiple'}
  <Accordion.Root defaultValue={[0]} multiple {onValueChange}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'array-item-value'}
  <Accordion.Root multiple {onValueChange}>
    <Accordion.Item value={itemValue}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'multiple-true'}
  <Accordion.Root multiple>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'multiple-false'}
  <Accordion.Root multiple={false}>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_1}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT_2}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'on-value-change-default'}
  <Accordion.Root {onValueChange} multiple>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>1</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value={1}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>2</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'on-value-change-custom'}
  <Accordion.Root {onValueChange} multiple>
    <Accordion.Item value="one">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>1</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="two">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>2</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'on-value-change-single'}
  <Accordion.Root {onValueChange} multiple={false}>
    <Accordion.Item value="one">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>1</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="two">
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>2</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{/if}
