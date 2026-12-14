<script lang="ts">
  import { untrack } from 'svelte';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../index.js';

  let {
    scenario,
    direction = 'ltr',
    keepMounted = false,
    openOnHover = false,
    initialTrigger = false,
    onOpenChange,
    onFirstSubmenuOpenChange,
    onSubmenuComplete,
  }: {
    scenario: string;
    direction?: 'ltr' | 'rtl';
    keepMounted?: boolean;
    openOnHover?: boolean;
    initialTrigger?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
    onFirstSubmenuOpenChange?: (open: boolean, details: any) => void;
    onSubmenuComplete?: (open: boolean) => void;
  } = $props();

  let anchorEl = $state<HTMLButtonElement | null>(null);
  let hasTrigger = $state(untrack(() => initialTrigger));
</script>

{#if scenario === 'nested-escape'}
  <DirectionProvider {direction}>
    <Menu.Root defaultOpen modal={false} {onOpenChange}>
      <Menu.Portal {keepMounted}>
        <Menu.Positioner anchor={document.body}>
          <Menu.Popup>
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger openOnHover={false} delay={0}>More</Menu.SubmenuTrigger>
              <Menu.Portal>
                <Menu.Positioner>
                  <Menu.Popup>
                    <Menu.Item>Leaf</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.SubmenuRoot>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  </DirectionProvider>
{:else if scenario === 'external-anchor'}
  <button type="button" onclick={(e) => (anchorEl = e.currentTarget)}>Open</button>
  <Menu.Root
    bind:open={
      () => Boolean(anchorEl),
      (nextOpen) => {
        if (!nextOpen) anchorEl = null;
      }
    }
    onOpenChange={(nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      if (!nextOpen) anchorEl = null;
    }}
  >
    <Menu.Portal {keepMounted}>
      <Menu.Positioner anchor={anchorEl}>
        <Menu.Popup>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger openOnHover={false} delay={0}>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Nested</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'sibling-submenus'}
  <Menu.Root defaultOpen modal={false} {onOpenChange}>
    <Menu.Portal>
      <Menu.Positioner anchor={document.body}>
        <Menu.Popup>
          <Menu.SubmenuRoot onOpenChange={onFirstSubmenuOpenChange}>
            <Menu.SubmenuTrigger {openOnHover} delay={0}>First</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>First item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger {openOnHover} delay={0}>Second</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Second item</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'initially-open-submenu'}
  <Menu.Root defaultOpen modal={false} {onOpenChange}>
    <Menu.Portal>
      <Menu.Positioner anchor={document.body}>
        <Menu.Popup>
          <Menu.SubmenuRoot defaultOpen onOpenChangeComplete={onSubmenuComplete}>
            <Menu.SubmenuTrigger openOnHover={false} delay={0}>More</Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Nested</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{:else if scenario === 'dynamic-trigger'}
  <Menu.Root defaultOpen modal={false} {onOpenChange}>
    {#if hasTrigger}
      <Menu.Trigger>Options</Menu.Trigger>
    {/if}
    <Menu.Portal>
      <Menu.Positioner anchor={document.body}>
        <Menu.Popup>
          <Menu.SubmenuRoot>
            <Menu.SubmenuTrigger
              openOnHover={false}
              onkeydown={(e: KeyboardEvent) => {
                if (e.key === 'F2') {
                  hasTrigger = true;
                }
              }}
            >
              More
            </Menu.SubmenuTrigger>
            <Menu.Portal>
              <Menu.Positioner>
                <Menu.Popup>
                  <Menu.Item>Nested</Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.SubmenuRoot>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
{/if}
