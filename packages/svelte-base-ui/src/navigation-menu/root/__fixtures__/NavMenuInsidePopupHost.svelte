<script lang="ts">
  import { NavigationMenu } from '../../index.js';
  import { Popover } from '../../../popover/index.js';
  import { PreviewCard } from '../../../preview-card/index.js';

  interface Props {
    container: 'popover' | 'preview-card' | 'nested-nav-menu';
    onLinkClick?: (event: MouseEvent) => void;
  }

  let { container, onLinkClick }: Props = $props();
</script>

{#if container === 'popover'}
  <Popover.Root defaultOpen>
    <Popover.Trigger>Open</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          <NavigationMenu.Root>
            <NavigationMenu.List>
              <NavigationMenu.Item>
                <NavigationMenu.Link href="#destination" onclick={onLinkClick}>
                  Destination
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else if container === 'preview-card'}
  <PreviewCard.Root defaultOpen>
    <PreviewCard.Trigger href="#preview">Preview</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup>
          <NavigationMenu.Root>
            <NavigationMenu.List>
              <NavigationMenu.Item>
                <NavigationMenu.Link href="#destination" onclick={onLinkClick}>
                  Destination
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else}
  <NavigationMenu.Root defaultValue="item-1">
    <NavigationMenu.List>
      <NavigationMenu.Item value="item-1">
        <NavigationMenu.Trigger>Trigger 1</NavigationMenu.Trigger>
        <NavigationMenu.Content data-testid="popup-1">
          <NavigationMenu.Root data-testid="nested-root">
            <NavigationMenu.List>
              <NavigationMenu.Item>
                <NavigationMenu.Link href="#nested">Nested Link</NavigationMenu.Link>
              </NavigationMenu.Item>
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </NavigationMenu.Content>
      </NavigationMenu.Item>
    </NavigationMenu.List>
    <NavigationMenu.Portal>
      <NavigationMenu.Positioner>
        <NavigationMenu.Popup>
          <NavigationMenu.Viewport />
        </NavigationMenu.Popup>
      </NavigationMenu.Positioner>
    </NavigationMenu.Portal>
  </NavigationMenu.Root>
{/if}
