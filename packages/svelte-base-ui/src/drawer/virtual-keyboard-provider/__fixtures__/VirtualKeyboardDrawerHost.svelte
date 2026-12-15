<script lang="ts">
  import * as Drawer from '../../index.parts.js';
  import type { DrawerRootChangeEventDetails } from '../../types.js';
  import DirectVirtualKeyboardTouchTarget from './DirectVirtualKeyboardTouchTarget.svelte';

  export type VirtualKeyboardHostVariant =
    | 'content-bottom-input'
    | 'content-shadow-host'
    | 'div-textarea'
    | 'div-overflow-textarea'
    | 'simple-input'
    | 'simple-textarea'
    | 'simple-shadow-host'
    | 'two-inputs-ab'
    | 'two-inputs-first-second'
    | 'content-top-input-and-button'
    | 'first-tap-popup'
    | 'input-and-button'
    | 'input-and-clear-button'
    | 'input-and-other-button'
    | 'label-control'
    | 'label-with-span'
    | 'label-with-other'
    | 'nested-drawer'
    | 'content-two-inputs'
    | 'div-single-input'
    | 'content-textarea-and-footer'
    | 'contenteditable'
    | 'contenteditable-nested'
    | 'wrapper-input'
    | 'two-scrollers'
    | 'two-scrollers-compact'
    | 'direct-touch-target'
    | 'outside-and-inside-inputs';

  interface Props {
    variant: VirtualKeyboardHostVariant;
    open?: boolean;
    defaultOpen?: boolean;
    modal?: boolean | 'trap-focus';
    withProvider?: boolean;
    withBackdrop?: boolean;
    initialFocus?: boolean;
    portalContainer?: HTMLElement | ShadowRoot | null;
    scrollStyle?: string;
    inputType?: string;
    inputDisabled?: boolean;
    inputStyle?: string;
    inputSwipeIgnore?: boolean;
    inputAutoFocus?: boolean;
    labelAssociation?: 'explicit' | 'implicit';
    onItemClick?: () => void;
    onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
  }

  let {
    variant,
    open,
    defaultOpen,
    modal = false,
    withProvider = true,
    withBackdrop = false,
    initialFocus,
    portalContainer,
    scrollStyle = 'height: 420px; overflow-y: auto; padding-bottom: 20px;',
    inputType = 'text',
    inputDisabled = false,
    inputStyle,
    inputSwipeIgnore = false,
    inputAutoFocus = false,
    labelAssociation = 'explicit',
    onItemClick,
    onOpenChange,
  }: Props = $props();

  function focusOnMount(el: HTMLElement) {
    if (inputAutoFocus) {
      el.focus();
    }
  }
</script>

{#snippet drawerPortalBody()}
  <Drawer.Portal container={portalContainer}>
    {#if withBackdrop}
      <Drawer.Backdrop data-testid="backdrop" />
    {/if}
    <Drawer.Viewport data-testid="viewport">
      {#if variant === 'first-tap-popup'}
        <Drawer.Popup
          data-testid="popup"
          {initialFocus}
          style="position: fixed; left: 0; top: calc(360px - var(--drawer-keyboard-inset, 0px));"
        >
          <input data-testid="input" type="text" />
          <button
            data-testid="item"
            type="button"
            onclick={onItemClick}
            style="display: block; width: 200px; height: 40px;"
          >
            Select item
          </button>
        </Drawer.Popup>
      {:else if variant === 'nested-drawer'}
        <Drawer.Popup data-testid="parent-popup" {initialFocus}>
          <input data-testid="input" type="text" />
          <Drawer.Root open modal={false}>
            <Drawer.Portal>
              <Drawer.Viewport>
                <Drawer.Popup>
                  <button type="button">Nested action</button>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      {:else}
        <Drawer.Popup data-testid="popup" {initialFocus}>
          {#if variant === 'content-bottom-input'}
            <Drawer.Content data-testid="scroll" style={scrollStyle}>
              <div style="height: 900px;"></div>
              <input data-testid="input" type="text" />
            </Drawer.Content>
          {:else if variant === 'content-shadow-host'}
            <Drawer.Content data-testid="scroll" style={scrollStyle}>
              <div style="height: 900px;"></div>
              <div data-testid="host"></div>
            </Drawer.Content>
          {:else if variant === 'div-textarea'}
            <div data-testid="scroll" style={scrollStyle}>
              <div style="height: 300px;"></div>
              <textarea data-testid="textarea"></textarea>
            </div>
          {:else if variant === 'div-overflow-textarea'}
            <div data-testid="scroll" style={scrollStyle}>
              <div style="height: 300px;"></div>
              <textarea data-testid="textarea" value={'line\n'.repeat(40)}></textarea>
            </div>
          {:else if variant === 'simple-input'}
            <div>
              <input
                {@attach focusOnMount}
                data-testid="input"
                type={inputType}
                disabled={inputDisabled}
                style={inputStyle}
                data-base-ui-swipe-ignore={inputSwipeIgnore ? '' : undefined}
              />
            </div>
          {:else if variant === 'simple-textarea'}
            <textarea data-testid="input" disabled={inputDisabled}></textarea>
          {:else if variant === 'simple-shadow-host'}
            <div data-testid="host"></div>
          {:else if variant === 'two-inputs-ab'}
            <div>
              <input data-testid="input-a" type="text" />
              <input data-testid="input-b" type="text" />
            </div>
          {:else if variant === 'two-inputs-first-second'}
            <input data-testid="first" type="text" />
            <input data-testid="second" type="text" />
          {:else if variant === 'content-top-input-and-button'}
            <Drawer.Content data-testid="scroll" style={scrollStyle}>
              <input data-testid="input" type="text" />
              <div style="height: 900px;"></div>
              <button data-testid="item" type="button">Item</button>
            </Drawer.Content>
          {:else if variant === 'input-and-button'}
            <input data-testid="input" type="text" />
            <button data-testid="button" type="button">Action</button>
          {:else if variant === 'input-and-clear-button'}
            <input data-testid="input" type="text" />
            <button data-testid="clear" type="button">Clear</button>
          {:else if variant === 'input-and-other-button'}
            <input data-testid="input" type="text" />
            <button data-testid="other" type="button">Other</button>
          {:else if variant === 'label-control'}
            <label data-testid="label" for="note">Note</label>
            <input data-testid="input" id="note" type="text" disabled={inputDisabled} />
          {:else if variant === 'label-with-span'}
            <label data-testid="label" for={labelAssociation === 'explicit' ? 'note' : undefined}>
              <span data-testid="label-text">Note</span>
              {#if labelAssociation === 'implicit'}
                <input data-testid="input" id="note" type="text" />
              {/if}
            </label>
            {#if labelAssociation === 'explicit'}
              <input data-testid="input" id="note" type="text" />
            {/if}
          {:else if variant === 'label-with-other'}
            <label data-testid="label" for="note">Note</label>
            <input data-testid="input" id="note" />
            <button data-testid="other" type="button">Other</button>
          {:else if variant === 'content-two-inputs'}
            <Drawer.Content data-testid="scroll" style={scrollStyle}>
              <input data-testid="first" type="text" />
              <div style="height: 900px;"></div>
              <input data-testid="second" type="text" />
            </Drawer.Content>
          {:else if variant === 'div-single-input'}
            <div data-testid="scroll" style={scrollStyle}>
              <input data-testid="input" type="text" />
            </div>
          {:else if variant === 'content-textarea-and-footer'}
            <Drawer.Content data-testid="scroll" style={scrollStyle}>
              <div style="height: 900px;"></div>
              <textarea data-testid="textarea"></textarea>
            </Drawer.Content>
            <div>
              <input data-testid="footer-input" type="text" />
            </div>
          {:else if variant === 'contenteditable'}
            <div data-testid="editor" contenteditable="true">Edit me</div>
          {:else if variant === 'contenteditable-nested'}
            <div data-testid="editor" contenteditable="true">
              <span data-testid="inner">Edit me</span>
            </div>
          {:else if variant === 'wrapper-input'}
            <div data-testid="wrapper" style="padding: 20px;">
              <input data-testid="input" type="text" />
            </div>
          {:else if variant === 'two-scrollers'}
            <div
              data-testid="scroll1"
              style="height: 200px; overflow-y: auto; padding-bottom: 10px;"
            >
              <div style="height: 600px;"></div>
              <input data-testid="input1" type="text" />
            </div>
            <div
              data-testid="scroll2"
              style="height: 200px; overflow-y: auto; padding-bottom: 10px;"
            >
              <div style="height: 600px;"></div>
              <input data-testid="input2" type="text" />
            </div>
          {:else if variant === 'two-scrollers-compact'}
            <div data-testid="scroll1" style="overflow-y: auto; padding-bottom: 10px;">
              <input data-testid="input1" type="text" />
            </div>
            <div data-testid="scroll2" style="overflow-y: auto;">
              <input data-testid="input2" type="text" />
            </div>
          {:else if variant === 'direct-touch-target'}
            <DirectVirtualKeyboardTouchTarget />
            <Drawer.Close>Close</Drawer.Close>
          {:else if variant === 'outside-and-inside-inputs'}
            <input data-testid="inside" type="text" />
          {/if}
        </Drawer.Popup>
      {/if}
    </Drawer.Viewport>
  </Drawer.Portal>
{/snippet}

{#snippet rootTree()}
  {#if open !== undefined}
    <Drawer.Root bind:open={() => open, () => {}} {modal} {onOpenChange}>
      {#if withProvider}
        <Drawer.VirtualKeyboardProvider>
          {@render drawerPortalBody()}
        </Drawer.VirtualKeyboardProvider>
      {:else}
        {@render drawerPortalBody()}
      {/if}
    </Drawer.Root>
  {:else}
    <Drawer.Root {defaultOpen} {modal} {onOpenChange}>
      {#if withProvider}
        <Drawer.VirtualKeyboardProvider>
          {@render drawerPortalBody()}
        </Drawer.VirtualKeyboardProvider>
      {:else}
        {@render drawerPortalBody()}
      {/if}
    </Drawer.Root>
  {/if}
{/snippet}

{#if variant === 'outside-and-inside-inputs'}
  <div>
    <input data-testid="outside" type="text" />
    {@render rootTree()}
  </div>
{:else}
  {@render rootTree()}
{/if}
