<script lang="ts">
  import { NavigationMenu } from '../index.js';

  let {
    delay = 0,
    closeDelay = 0,
    onValueChange,
  }: {
    delay?: number;
    closeDelay?: number;
    onValueChange?: (value: any, details: any) => void;
  } = $props();
</script>

<NavigationMenu.Root {delay} {closeDelay} {onValueChange} data-testid="nm-root">
  <NavigationMenu.List
    data-testid="nm-list"
    style="display: flex; gap: 16px; list-style: none; padding: 0; margin: 0;"
  >
    <NavigationMenu.Item value="docs">
      <NavigationMenu.Trigger data-testid="nm-t-docs">Docs</NavigationMenu.Trigger>
      <NavigationMenu.Content data-testid="nm-c-docs">
        <NavigationMenu.Link href="#intro" active data-testid="nm-link-intro">
          Intro
        </NavigationMenu.Link>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
    <NavigationMenu.Item value="guides">
      <NavigationMenu.Trigger data-testid="nm-t-guides">Guides</NavigationMenu.Trigger>
      <NavigationMenu.Content data-testid="nm-c-guides">
        <NavigationMenu.Link href="#guide" data-testid="nm-link-guide">
          Guide
        </NavigationMenu.Link>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  </NavigationMenu.List>
  <NavigationMenu.Portal>
    <NavigationMenu.Positioner data-testid="nm-pos">
      <NavigationMenu.Popup data-testid="nm-popup">
        <NavigationMenu.Viewport data-testid="nm-viewport" />
      </NavigationMenu.Popup>
    </NavigationMenu.Positioner>
  </NavigationMenu.Portal>
</NavigationMenu.Root>
