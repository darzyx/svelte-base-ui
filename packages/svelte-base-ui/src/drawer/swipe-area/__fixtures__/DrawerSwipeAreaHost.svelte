<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Drawer } from '../../index.js';
  import type { DialogStore } from '../../../dialog/store/DialogStore.svelte.js';
  import type { DrawerProviderContextValue } from '../../DrawerContext.svelte.js';
  import type { DrawerRootChangeEventDetails, DrawerSwipeDirection } from '../../types.js';
  import DrawerSwipeAreaProbes from './DrawerSwipeAreaProbes.svelte';

  let {
    mode,
    disabled = false,
    swipeDirection,
    rootSwipeDirection = 'down',
    id,
    onOpenChange,
    storeRef,
    providerRef,
    onLayoutEffect,
    onPassiveEffect,
    styleText = '',
  }: {
    mode:
      | 'basic'
      | 'with-popup'
      | 'overshoot'
      | 'transform-distance'
      | 'zero-height'
      | 'controlled-reject'
      | 'mid-gesture-disable'
      | 'mid-gesture-disable-click'
      | 'id-change'
      | 'outside-button'
      | 'trusted-release'
      | 'size-threshold'
      | 'regrab-exit';
    disabled?: boolean;
    swipeDirection?: DrawerSwipeDirection;
    rootSwipeDirection?: DrawerSwipeDirection;
    id?: string;
    onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
    storeRef?: { current: DialogStore<unknown> | null };
    providerRef?: { current: DrawerProviderContextValue | null };
    onLayoutEffect?: () => void;
    onPassiveEffect?: () => void;
    styleText?: string;
  } = $props();

  const attach100x100: Attachment<HTMLElement> = (node) => {
    Object.defineProperties(node, {
      offsetHeight: { configurable: true, value: 100 },
      offsetWidth: { configurable: true, value: 100 },
    });
  };

  const attachWidth100: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetWidth', { configurable: true, value: 100 });
  };

  const attachZeroHeightWidth100: Attachment<HTMLElement> = (node) => {
    Object.defineProperties(node, {
      offsetHeight: { configurable: true, value: 0 },
      offsetWidth: { configurable: true, value: 100 },
    });
  };

  const attachHeight100: Attachment<HTMLElement> = (node) => {
    Object.defineProperty(node, 'offsetHeight', { configurable: true, value: 100 });
  };
</script>

{#if styleText}
  {@html `<style>${styleText}</style>`}
{/if}

{#if mode === 'basic'}
  <Drawer.Root {onOpenChange} swipeDirection={rootSwipeDirection}>
    <Drawer.SwipeArea data-testid="swipe-area" {disabled} {swipeDirection} />
  </Drawer.Root>
{:else if mode === 'with-popup'}
  <Drawer.Root {onOpenChange} swipeDirection={rootSwipeDirection}>
    <Drawer.SwipeArea data-testid="swipe-area" {disabled} {swipeDirection} />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'overshoot'}
  <Drawer.Provider>
    <Drawer.Indent data-testid="indent" />
    <Drawer.Root>
      <Drawer.SwipeArea data-testid="swipe-area" swipeDirection="left" />
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport>
          <Drawer.Popup data-testid="popup" {@attach attach100x100}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
{:else if mode === 'transform-distance'}
  <Drawer.Root swipeDirection="left">
    <Drawer.SwipeArea data-testid="swipe-area" swipeDirection="right" />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup
          data-testid="popup"
          style={{ transform: 'matrix(1, 0, 0, 1, 60, 0)' }}
          {@attach attachWidth100}
        >
          Drawer
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'zero-height'}
  <Drawer.Provider>
    <Drawer.Indent data-testid="indent" />
    <Drawer.Root>
      <Drawer.SwipeArea data-testid="swipe-area" swipeDirection="left" />
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport>
          <Drawer.Popup {@attach attachZeroHeightWidth100}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
{:else if mode === 'controlled-reject'}
  <Drawer.Root bind:open={() => false, () => {}} {onOpenChange}>
    <Drawer.SwipeArea data-testid="swipe-area" />
    <Drawer.Portal keepMounted>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup" {@attach attachHeight100}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'mid-gesture-disable'}
  <Drawer.Provider>
    <DrawerSwipeAreaProbes {providerRef} />
    <Drawer.Root>
      <Drawer.SwipeArea data-testid="swipe-area" {disabled} {@attach attachHeight100} />
      <DrawerSwipeAreaProbes {onLayoutEffect} {onPassiveEffect} />
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup data-testid="popup" {@attach attachHeight100}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
{:else if mode === 'mid-gesture-disable-click'}
  <Drawer.Root>
    <Drawer.SwipeArea data-testid="swipe-area" {disabled} />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'id-change'}
  <Drawer.Root>
    <DrawerSwipeAreaProbes {storeRef} />
    <Drawer.SwipeArea data-testid="swipe-area" {id} />
  </Drawer.Root>
{:else if mode === 'outside-button'}
  <button type="button">Outside</button>
  <Drawer.Root modal={false}>
    <Drawer.SwipeArea data-testid="swipe-area" />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup" initialFocus={false}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'trusted-release'}
  <div>
    <div
      data-testid="outside-target"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100px;"
    ></div>
    <Drawer.Root>
      <Drawer.SwipeArea
        data-testid="swipe-area"
        style={{ position: 'fixed', bottom: '0px', left: '0px', width: '100%', height: '40px' }}
      />
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup
            data-testid="popup"
            style={{
              position: 'fixed',
              bottom: '0px',
              left: '0px',
              width: '100%',
              height: '150px',
            }}
          >
            Drawer
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'size-threshold'}
  <Drawer.Root>
    <Drawer.SwipeArea data-testid="swipe-area" />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup" style={{ height: '200px' }}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'regrab-exit'}
  <Drawer.Root>
    <Drawer.SwipeArea data-testid="swipe-area" />
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup class="swipe-regrab-popup" data-testid="popup">
          <Drawer.Close>Close</Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{/if}
