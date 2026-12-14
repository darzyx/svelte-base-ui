<script lang="ts">
  import type { Snippet } from 'svelte';
  import { NavigationMenu } from '../index.js';

  let {
    mode = 'root',
    value,
    children,
  }: {
    mode?: 'root' | 'item' | 'list' | 'list-item' | 'portal' | 'positioner';
    value?: any;
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'root'}
  <NavigationMenu.Root {value}>
    {@render children?.()}
  </NavigationMenu.Root>
{:else if mode === 'item'}
  <NavigationMenu.Root {value}>
    <NavigationMenu.Item>
      {@render children?.()}
    </NavigationMenu.Item>
  </NavigationMenu.Root>
{:else if mode === 'list'}
  <NavigationMenu.Root {value}>
    <NavigationMenu.List>
      {@render children?.()}
    </NavigationMenu.List>
  </NavigationMenu.Root>
{:else if mode === 'list-item'}
  <NavigationMenu.Root {value}>
    <NavigationMenu.List>
      <NavigationMenu.Item>
        {@render children?.()}
      </NavigationMenu.Item>
    </NavigationMenu.List>
  </NavigationMenu.Root>
{:else if mode === 'portal'}
  <NavigationMenu.Root value={value ?? 'test'}>
    <NavigationMenu.Portal>
      {@render children?.()}
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{:else if mode === 'positioner'}
  <NavigationMenu.Root value={value ?? 'test'}>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        {@render children?.()}
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{/if}
