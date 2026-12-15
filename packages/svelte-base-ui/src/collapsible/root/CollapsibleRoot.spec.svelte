<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { expectType } from '../../test/expectType.js';
  import { Collapsible } from '../index.js';
  import type {
    CollapsiblePanelProps,
    CollapsiblePanelState,
    CollapsibleRootChangeEventDetails,
    CollapsibleRootChangeEventReason,
    CollapsibleRootProps,
    CollapsibleRootState,
    CollapsibleTriggerProps,
    CollapsibleTriggerState,
  } from '../index.js';

  const rootProps = {} as ComponentProps<typeof Collapsible.Root>;
  const triggerProps = {} as ComponentProps<typeof Collapsible.Trigger>;
  const panelProps = {} as ComponentProps<typeof Collapsible.Panel>;
  const rootState = {} as CollapsibleRootState;
  const triggerState = {} as CollapsibleTriggerState;
  const panelState = {} as CollapsiblePanelState;

  expectType<CollapsibleRootProps, typeof rootProps>(rootProps);
  expectType<CollapsibleTriggerProps, typeof triggerProps>(triggerProps);
  expectType<CollapsiblePanelProps, typeof panelProps>(panelProps);
  expectType<CollapsibleRootState, typeof rootState>(rootState);
  expectType<CollapsibleTriggerState, typeof triggerState>(triggerState);
  expectType<CollapsiblePanelState, typeof panelState>(panelState);

  const handleOpenChange: NonNullable<CollapsibleRootProps['onOpenChange']> = (
    open,
    eventDetails,
  ) => {
    expectType<boolean, typeof open>(open);
    expectType<CollapsibleRootChangeEventDetails, typeof eventDetails>(eventDetails);
  };

  const changeReason = null as unknown as CollapsibleRootChangeEventReason;
  const changeDetails = null as unknown as CollapsibleRootChangeEventDetails;

  expectType<CollapsibleRootChangeEventReason, typeof changeReason>(changeReason);
  expectType<CollapsibleRootChangeEventDetails, typeof changeDetails>(changeDetails);
</script>

<Collapsible.Root onOpenChange={handleOpenChange}>
  {#snippet render(props, state)}
    {expectType<CollapsibleRootState, typeof state>(state)}
    <div {...props}></div>
  {/snippet}
  <Collapsible.Trigger>
    {#snippet render(props, state)}
      {expectType<CollapsibleTriggerState, typeof state>(state)}
      <button {...props}></button>
    {/snippet}
  </Collapsible.Trigger>
  <Collapsible.Panel>
    {#snippet render(props, state)}
      {expectType<CollapsiblePanelState, typeof state>(state)}
      <div {...props}></div>
    {/snippet}
  </Collapsible.Panel>
</Collapsible.Root>
