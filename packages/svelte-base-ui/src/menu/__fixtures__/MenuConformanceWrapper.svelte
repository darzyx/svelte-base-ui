<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Menu } from '../index.js';

  let {
    mode = 'root',
    children,
  }: {
    mode?:
      | 'root'
      | 'portal'
      | 'positioner'
      | 'popup'
      | 'group'
      | 'radio-group'
      | 'checkbox-item'
      | 'radio-item'
      | 'submenu';
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'root'}
  <Menu.Root open>{@render children?.()}</Menu.Root>
{:else if mode === 'portal'}
  <Menu.Root open>
    <Menu.Portal>{@render children?.()}</Menu.Portal>
  </Menu.Root>
{:else if mode === 'positioner'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>{@render children?.()}</Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if mode === 'popup'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>{@render children?.()}</Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if mode === 'group'}
  <Menu.Root open>
    <Menu.Group>{@render children?.()}</Menu.Group>
  </Menu.Root>
{:else if mode === 'radio-group'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup value="a">{@render children?.()}</Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if mode === 'checkbox-item'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.CheckboxItem checked>{@render children?.()}</Menu.CheckboxItem>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if mode === 'radio-item'}
  <Menu.Root open>
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup>
          <Menu.RadioGroup value="a">
            <Menu.RadioItem value="a">{@render children?.()}</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if mode === 'submenu'}
  <Menu.Root open>
    <Menu.SubmenuRoot>{@render children?.()}</Menu.SubmenuRoot>
  </Menu.Root>
{/if}
