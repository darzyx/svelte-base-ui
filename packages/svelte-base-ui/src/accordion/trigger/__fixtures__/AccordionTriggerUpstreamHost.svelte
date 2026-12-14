<script lang="ts">
  import { Accordion } from '../../index.js';

  interface Props {
    scenario:
      | 'disabled'
      | 'disabled-non-native'
      | 'non-native-tabbable'
      | 'no-data-value'
      | 'data-index'
      | 'data-panel-open';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'disabled'}
  <Accordion.Root>
    <Accordion.Item disabled>
      <Accordion.Header>
        <Accordion.Trigger>Trigger</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>Panel</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'disabled-non-native'}
  <Accordion.Root>
    <Accordion.Item disabled>
      <Accordion.Header>
        <Accordion.Trigger nativeButton={false}>
          {#snippet render(props)}
            <span {...props}>Trigger</span>
          {/snippet}
        </Accordion.Trigger>
      </Accordion.Header>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'non-native-tabbable'}
  <Accordion.Root>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger nativeButton={false}>
          {#snippet render(props)}
            <span {...props}>Trigger</span>
          {/snippet}
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>Panel</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'no-data-value'}
  <Accordion.Root value={['a', 'b']} multiple>
    <Accordion.Item value="a">
      <Accordion.Header>
        <Accordion.Trigger>header a</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>panel a</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item value="b">
      <Accordion.Header>
        <Accordion.Trigger>header b</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>panel b</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'data-index'}
  <Accordion.Root>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>first</Accordion.Trigger>
      </Accordion.Header>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>
        <Accordion.Trigger>second</Accordion.Trigger>
      </Accordion.Header>
    </Accordion.Item>
  </Accordion.Root>
{:else if scenario === 'data-panel-open'}
  <Accordion.Root value={['a']}>
    <Accordion.Item value="a">
      <Accordion.Header>
        <Accordion.Trigger>header a</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>panel a</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Root>
{/if}
