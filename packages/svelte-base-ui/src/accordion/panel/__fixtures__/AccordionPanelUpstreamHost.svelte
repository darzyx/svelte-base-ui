<script lang="ts">
  import { Accordion } from '../../index.js';

  const PANEL_CONTENT = 'This is panel content';

  interface Props {
    scenario:
      | 'warn-hidden-until-found'
      | 'ssr-inline'
      | 'root-keep-mounted'
      | 'root-hidden-until-found-override'
      | 'switch-exit-transition';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'warn-hidden-until-found'}
  <Accordion.Root>
    <Accordion.Item>
      <Accordion.Panel hiddenUntilFound keepMounted={false}>{PANEL_CONTENT}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'ssr-inline'}
  <Accordion.Root defaultValue={[0]}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel
        data-testid="panel"
        style={{
          animationDuration: '100ms',
          animationName: 'panel-slide-down',
          animationTimingFunction: 'linear',
        }}
      >
        {PANEL_CONTENT}
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'root-keep-mounted'}
  <Accordion.Root keepMounted>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT}</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'root-hidden-until-found-override'}
  <Accordion.Root hiddenUntilFound keepMounted>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>{PANEL_CONTENT}</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value={1}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel hiddenUntilFound={false} keepMounted={false}>
        Overridden panel
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'switch-exit-transition'}
  <Accordion.Root defaultValue={[0]} multiple={false}>
    <Accordion.Item value={0}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 1</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel class="transition-test-panel" data-testid="panel-1" keepMounted>
        First panel
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value={1}>
      <Accordion.Header>
        <Accordion.Trigger>Trigger 2</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel class="transition-test-panel" data-testid="panel-2" keepMounted>
        Second panel
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{/if}
