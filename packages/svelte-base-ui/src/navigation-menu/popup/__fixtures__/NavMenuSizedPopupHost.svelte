<script lang="ts">
  import { NavigationMenu } from '../../index.js';

  interface Props {
    value?: string | null | undefined;
    keepMountedPortal?: boolean;
  }

  let { value = undefined, keepMountedPortal = false }: Props = $props();
</script>

{@html `<style>
  .test-navigation-menu-popup {
    transition: width 100ms, height 100ms;
    width: var(--popup-width);
    height: var(--popup-height);
  }
</style>`}

<NavigationMenu.Root {value}>
  <NavigationMenu.List style="display: flex;">
    <NavigationMenu.Item value="wide">
      <NavigationMenu.Trigger>Wide</NavigationMenu.Trigger>
      <NavigationMenu.Content>
        <div style="width: 700px; height: 400px;">Wide panel</div>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
    <NavigationMenu.Item value="narrow">
      <NavigationMenu.Trigger>Narrow</NavigationMenu.Trigger>
      <NavigationMenu.Content>
        <div style="width: 300px; height: 200px;">Narrow panel</div>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  </NavigationMenu.List>
  <NavigationMenu.Portal keepMounted={keepMountedPortal}>
    <NavigationMenu.Positioner data-testid="positioner">
      <NavigationMenu.Popup data-testid="popup" class="test-navigation-menu-popup">
        <NavigationMenu.Viewport />
      </NavigationMenu.Popup>
    </NavigationMenu.Positioner>
  </NavigationMenu.Portal>
</NavigationMenu.Root>
