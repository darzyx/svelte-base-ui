<script lang="ts">
  import { Drawer } from '../../index.js';

  interface Props {
    variant: 'single-input' | 'two-inputs' | 'alignment';
    textarea?: boolean;
  }

  let { variant, textarea = false }: Props = $props();
</script>

{#if variant === 'single-input'}
  <Drawer.Root open modal={false}>
    <Drawer.VirtualKeyboardProvider>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <input data-testid="input" type="text" />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.VirtualKeyboardProvider>
  </Drawer.Root>
{:else if variant === 'two-inputs'}
  <Drawer.Root open modal={false}>
    <Drawer.VirtualKeyboardProvider>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <input data-testid="first" type="text" />
            <input data-testid="second" type="text" />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.VirtualKeyboardProvider>
  </Drawer.Root>
{:else if variant === 'alignment'}
  <Drawer.Root open modal={false}>
    <Drawer.VirtualKeyboardProvider>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Content data-testid="scroll" style="height: 420px; overflow-y: auto">
              <div style="height: 900px"></div>
              {#if textarea}
                <textarea data-testid="input"></textarea>
              {:else}
                <input data-testid="input" type="text" />
              {/if}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.VirtualKeyboardProvider>
  </Drawer.Root>
{/if}
