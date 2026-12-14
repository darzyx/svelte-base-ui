<script lang="ts">
  import { Tabs } from '../../index.js';

  let {
    mode = 'index',
    onTransitionEnd,
  }: {
    mode?: 'outside' | 'shared-value' | 'index' | 'enter-anim' | 'exit-anim';
    onTransitionEnd?: () => void;
  } = $props();

  let shadowedMounted = $state(true);
</script>

{#if mode === 'outside'}
  <Tabs.Panel value="1" keepMounted />
{:else if mode === 'shared-value'}
  <button type="button" onclick={() => (shadowedMounted = false)}>unmount shadowed</button>
  <Tabs.Root bind:value={() => 'a', () => {}}>
    <Tabs.List>
      <Tabs.Tab value="a">A</Tabs.Tab>
      <Tabs.Tab value="b">B</Tabs.Tab>
    </Tabs.List>
    {#if shadowedMounted}
      <Tabs.Panel value="b" keepMounted data-testid="shadowed" />
    {/if}
    <Tabs.Panel value="b" keepMounted data-testid="owner" />
  </Tabs.Root>
{:else if mode === 'enter-anim'}
  <div>
    {@html `<style>
      .animation-test-panel {
        transition: opacity 20ms;
      }
      .animation-test-panel[data-starting-style],
      .animation-test-panel[data-ending-style] {
        opacity: 0;
      }
    </style>`}
    <Tabs.Root defaultValue="one">
      <Tabs.List>
        <Tabs.Tab value="one">One</Tabs.Tab>
        <Tabs.Tab value="two">Two</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="one">Panel one</Tabs.Panel>
      <Tabs.Panel
        class="animation-test-panel"
        data-testid="panel-two"
        ontransitionend={onTransitionEnd}
        value="two"
      >
        Panel two
      </Tabs.Panel>
    </Tabs.Root>
  </div>
{:else if mode === 'exit-anim'}
  <div>
    {@html `<style>
      @keyframes test-anim {
        to {
          opacity: 0;
        }
      }
      .animation-test-panel[data-ending-style] {
        animation: test-anim 100ms;
      }
    </style>`}
    <Tabs.Root defaultValue="one">
      <Tabs.List>
        <Tabs.Tab value="one">One</Tabs.Tab>
        <Tabs.Tab value="two">Two</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel class="animation-test-panel" data-testid="panel-one" value="one">
        Panel one
      </Tabs.Panel>
      <Tabs.Panel value="two">Panel two</Tabs.Panel>
    </Tabs.Root>
  </div>
{:else}
  <Tabs.Root defaultValue="one">
    <Tabs.List>
      <Tabs.Tab value="one" />
    </Tabs.List>
    <Tabs.Panel value="one" data-testid="panel" />
  </Tabs.Root>
{/if}
