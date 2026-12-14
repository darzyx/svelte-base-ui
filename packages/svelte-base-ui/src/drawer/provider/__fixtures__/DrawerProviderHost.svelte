<script lang="ts">
  import { Drawer } from '../../index.js';
  import DrawerProviderControls from './DrawerProviderControls.svelte';
  import DrawerProviderClosedLeakProbe from './DrawerProviderClosedLeakProbe.svelte';

  let {
    mode,
    firstOpen = false,
    secondOpen = false,
    showSecond = true,
    showIndent = true,
    manualDrawer = {},
    missingDrawer = {},
    drawerRefs = [],
  }: {
    mode: 'multiple' | 'controls' | 'leak' | 'visual' | 'no-provider';
    firstOpen?: boolean;
    secondOpen?: boolean;
    showSecond?: boolean;
    showIndent?: boolean;
    manualDrawer?: object;
    missingDrawer?: object;
    drawerRefs?: Array<WeakRef<object>>;
  } = $props();
</script>

{#if mode === 'multiple'}
  <Drawer.Provider>
    <Drawer.IndentBackground data-testid="background" />
    <Drawer.Root open={firstOpen}>First drawer</Drawer.Root>
    {#if showSecond}
      <Drawer.Root open={secondOpen}>Second drawer</Drawer.Root>
    {/if}
  </Drawer.Provider>
{:else if mode === 'controls'}
  <Drawer.Provider>
    <Drawer.IndentBackground data-testid="background" />
    <DrawerProviderControls {manualDrawer} {missingDrawer} />
  </Drawer.Provider>
{:else if mode === 'leak'}
  <Drawer.Provider>
    <DrawerProviderClosedLeakProbe {drawerRefs} />
  </Drawer.Provider>
{:else if mode === 'visual'}
  <Drawer.Provider>
    {#if showIndent}
      <Drawer.Indent data-testid="indent" />
    {/if}
    <DrawerProviderControls {manualDrawer} {missingDrawer} />
  </Drawer.Provider>
{:else if mode === 'no-provider'}
  <Drawer.Indent data-testid="indent" />
  <Drawer.IndentBackground data-testid="background" />
{/if}
