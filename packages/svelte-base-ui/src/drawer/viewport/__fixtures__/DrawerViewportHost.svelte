<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Combobox } from '../../../combobox/index.js';
  import { FloatingPortal } from '../../../floating/index.js';
  import { Slider } from '../../../slider/index.js';
  import { Drawer } from '../../index.js';
  import type {
    DrawerRootChangeEventDetails,
    DrawerSnapPoint,
    DrawerSnapPointChangeEventDetails,
    DrawerSwipeDirection,
  } from '../../types.js';
  import DrawerViewportPhaseProbes from './DrawerViewportPhaseProbes.svelte';

  let {
    mode,
    open = true,
    defaultOpen: _defaultOpen = false,
    modal = true,
    keepMounted = false,
    swipeDirection = 'down',
    snapPoints,
    snapPoint,
    defaultSnapPoint,
    snapToSequentialPoints = false,
    onOpenChange,
    onSnapPointChange,
    onTouchMove,
    onClick,
    container,
    axisIgnore,
    crossAxisKind,
    showPopup = true,
    showViewport = true,
    childOpen = true,
    popupHeight,
    popupWidth,
    viewportHeight,
    onLayoutEffect,
    onPassiveEffect,
    onPassiveCleanup,
  }: {
    mode:
      | 'basic'
      | 'with-content-text'
      | 'outside-text'
      | 'button'
      | 'shadow-hit'
      | 'shadow-real'
      | 'two-scrollers'
      | 'svg-scroll'
      | 'non-interactive-click'
      | 'swipe-ignore'
      | 'axis-ignore'
      | 'axis-cross-snap'
      | 'axis-nested-ignore'
      | 'portaled-descendant'
      | 'portaled-combobox'
      | 'legacy-swipe-ignore'
      | 'drawer-content-target'
      | 'drawer-content-button'
      | 'nested-child-button'
      | 'scroll-y'
      | 'scroll-ancestor'
      | 'body-scroll-snap'
      | 'range-input'
      | 'slider-range'
      | 'input-selection'
      | 'textarea-selection'
      | 'contenteditable-selection'
      | 'text-selection'
      | 'scroll-x'
      | 'expand-collapsed-cross'
      | 'mixed-axis-scroll'
      | 'nested-child-snap'
      | 'no-popup'
      | 'toggle-popup'
      | 'prevent-unmount'
      | 'provider-progress'
      | 'phase-snap-progress'
      | 'phase-reopen-reset'
      | 'phase-nested-close'
      | 'phase-teardown'
      | 'non-overflow-scroll';
    open?: boolean;
    defaultOpen?: boolean;
    modal?: boolean;
    keepMounted?: boolean;
    swipeDirection?: DrawerSwipeDirection;
    snapPoints?: Array<DrawerSnapPoint>;
    snapPoint?: DrawerSnapPoint | null;
    defaultSnapPoint?: DrawerSnapPoint | null;
    snapToSequentialPoints?: boolean;
    onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
    onSnapPointChange?: (
      snapPoint: DrawerSnapPoint | null,
      details: DrawerSnapPointChangeEventDetails,
    ) => void;
    onTouchMove?: (event: TouchEvent) => void;
    onClick?: () => void;
    container?: HTMLElement | ShadowRoot | null;
    axisIgnore?: string;
    crossAxisKind?: 'marked' | 'scrollable' | 'HTML scroller' | 'SVG scroller' | 'axis ignore marker';
    showPopup?: boolean;
    showViewport?: boolean;
    childOpen?: boolean;
    popupHeight?: number;
    popupWidth?: number;
    viewportHeight?: number;
    onLayoutEffect?: () => void;
    onPassiveEffect?: (v: unknown) => void;
    onPassiveCleanup?: (v: unknown) => void;
  } = $props();

  const attachViewportHeight: Attachment<HTMLElement> = (node) => {
    if (viewportHeight !== undefined) {
      Object.defineProperty(node, 'offsetHeight', { configurable: true, value: viewportHeight });
    }
  };

  const attachPopupMetrics: Attachment<HTMLElement> = (node) => {
    if (popupHeight !== undefined) {
      Object.defineProperty(node, 'offsetHeight', { configurable: true, value: popupHeight });
    }
    if (popupWidth !== undefined) {
      Object.defineProperty(node, 'offsetWidth', { configurable: true, value: popupWidth });
    }
  };

  const comboboxItems = [
    'Apple',
    'Banana',
    'Cherry',
    'Date',
    'Elderberry',
    'Fig',
    'Grape',
    'Honeydew',
    'Kiwi',
    'Lime',
  ];
</script>

{#if mode === 'basic'}
  <Drawer.Root
    {open}
    {modal}
    {swipeDirection}
    {snapPoints}
    {snapPoint}
    {defaultSnapPoint}
    {snapToSequentialPoints}
    {onOpenChange}
    {onSnapPointChange}
  >
    <Drawer.Portal {keepMounted}>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport" {@attach attachViewportHeight}>
        <Drawer.Popup data-testid="popup" {@attach attachPopupMetrics}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'with-content-text'}
  <Drawer.Root {open} {swipeDirection} {snapPoints}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport" {@attach attachViewportHeight}>
        <Drawer.Popup data-testid="popup" {@attach attachPopupMetrics}>
          <Drawer.Content data-testid="content">
            <span data-testid="text">Selectable</span>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'outside-text'}
  <div>
    <span data-testid="outside-text">Outside selection</span>
    <span data-testid="outside">Outside</span>
    <Drawer.Root {open}>
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        <Drawer.Viewport data-testid="viewport">
          <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>
{:else if mode === 'button'}
  <Drawer.Root {open}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          <button type="button" data-testid="button">Action</button>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'shadow-hit'}
  <Drawer.Root open>
    <Drawer.Portal {container}>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <div data-testid="target">Target</div>
          <div data-base-ui-swipe-ignore="" data-testid="ignored">Ignore</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'shadow-real'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal {container}>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup
          data-testid="popup"
          style={{ position: 'fixed', top: '0px', left: '0px', width: '200px', height: '200px' }}
        >
          Content
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'two-scrollers'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <div data-testid="scroll" style="overflow-y: auto; max-height: 40px;">
            <button type="button" data-testid="button">Action</button>
            <div style="height: 120px;"></div>
          </div>
          <div data-testid="other-scroll" style="overflow-y: auto; max-height: 40px;">
            <div style="height: 120px;"></div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'svg-scroll'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          <div data-testid="scroll" style="overflow-y: auto; max-height: 40px;">
            <svg width="20" height="20">
              <rect data-testid="rect" width="20" height="20"></rect>
            </svg>
            <div style="height: 120px;"></div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'non-interactive-click'}
  <Drawer.Root open {onOpenChange}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <Drawer.Content>
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div data-testid="target" onclick={onClick}>Action</div>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'swipe-ignore'}
  <Drawer.Root open {onOpenChange}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup>
          <Drawer.Content>
            <div data-testid="target" data-base-ui-swipe-ignore="">Action</div>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'axis-ignore'}
  <Drawer.Root open {onOpenChange} {swipeDirection}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div data-testid="target" data-base-ui-swipe-ignore={axisIgnore}>Carousel</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'axis-cross-snap'}
  <Drawer.Root open snapPoints={[200, 360]} {onSnapPointChange}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div
            data-testid="target"
            data-base-ui-swipe-ignore={crossAxisKind === 'marked' ? 'x' : undefined}
            style={crossAxisKind === 'scrollable' ? 'overflow-x: auto;' : undefined}
          >
            Carousel
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'axis-nested-ignore'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div data-base-ui-swipe-ignore="">
            <div data-testid="target" data-base-ui-swipe-ignore="x">Carousel</div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'portaled-descendant'}
  <Drawer.Root open>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup>
          <Drawer.Content>Content</Drawer.Content>
          <FloatingPortal {container}>
            <div data-testid="portaled-popup">Portaled popup</div>
          </FloatingPortal>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'portaled-combobox'}
  <Drawer.Root open {onOpenChange}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <Drawer.Content>
            <Combobox.Root defaultOpen items={comboboxItems}>
              <Combobox.Input />
              <Combobox.Portal>
                <Combobox.Positioner>
                  <Combobox.Popup>
                    <Combobox.List style={{ maxHeight: '40px', overflow: 'auto' }}>
                      {#snippet item(value)}
                        <Combobox.Item {value}>{value}</Combobox.Item>
                      {/snippet}
                    </Combobox.List>
                  </Combobox.Popup>
                </Combobox.Positioner>
              </Combobox.Portal>
            </Combobox.Root>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'legacy-swipe-ignore'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup>
          <div data-testid="target" data-swipe-ignore="">Action</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'drawer-content-target'}
  <Drawer.Root open {onOpenChange} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          <Drawer.Content>
            <div data-testid="target">Action</div>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'drawer-content-button'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup>
          <Drawer.Content>
            <button type="button" data-testid="button">Action</button>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'nested-child-button'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Viewport data-testid="parent-viewport">
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open swipeDirection="down">
            <Drawer.Portal>
              <Drawer.Viewport data-testid="child-viewport">
                <Drawer.Popup data-testid="child-popup">
                  <button type="button" data-testid="child-button">Action</button>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'scroll-y'}
  <Drawer.Root open {onOpenChange} {swipeDirection} {snapPoints}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport ontouchmove={onTouchMove}>
        <Drawer.Popup data-testid="popup">
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            data-testid="scroll"
            ontouchmove={onTouchMove}
            style="overflow-y: auto; max-height: 40px; height: 40px;"
          >
            <div style="height: 120px;">Scrollable content</div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'scroll-ancestor'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <div data-testid="scroll" style="overflow-y: auto; max-height: 40px;">
          <Drawer.Popup>
            <Drawer.Content>
              <span data-testid="item">Scrollable content</span>
            </Drawer.Content>
          </Drawer.Popup>
        </div>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'body-scroll-snap'}
  <div style="height: 5000px;"></div>
  <Drawer.Root open modal={false} swipeDirection="down" snapPoints={[300, 100]}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport style={{ position: 'fixed', inset: '0', pointerEvents: 'none' }}>
        <Drawer.Popup
          data-testid="popup"
          style={{
            position: 'absolute',
            left: '0',
            right: '0',
            bottom: '0',
            height: '300px',
            pointerEvents: 'auto',
            transform:
              'translateY(calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y)))',
          }}
        >
          <div data-testid="drag" style="height: 100px;">Drag</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'range-input'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <input type="range" data-testid="range" />
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'slider-range'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <Slider.Root defaultValue={50}>
            <Slider.Control>
              <Slider.Track>
                <Slider.Indicator />
                <Slider.Thumb />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'input-selection'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <input data-testid="input" value="Selectable text" />
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'textarea-selection'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <textarea data-testid="textarea" value="Selectable text"></textarea>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'contenteditable-selection'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div contenteditable="true" data-testid="editable">Selectable text</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'text-selection'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <span data-testid="text">Selectable text</span>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'scroll-x'}
  <Drawer.Root open {onOpenChange} {swipeDirection}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup data-testid="popup">
          <div data-testid="scroll" style="overflow-x: auto; max-width: 40px; width: 40px;">
            <div style="width: 120px; height: 40px;">Scrollable content</div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'expand-collapsed-cross'}
  <Drawer.Root
    defaultOpen
    swipeDirection="down"
    snapPoints={['100px', '200px']}
    defaultSnapPoint="100px"
    {onSnapPointChange}
  >
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport" {@attach attachViewportHeight}>
        <Drawer.Popup data-testid="popup" {@attach attachPopupMetrics}>
          <div
            data-testid="scroll"
            data-base-ui-swipe-ignore={crossAxisKind === 'axis ignore marker' ? 'x' : undefined}
            style={crossAxisKind === 'axis ignore marker' ? undefined : 'overflow-x: auto;'}
          >
            {#if crossAxisKind === 'SVG scroller'}
              <svg>
                <rect data-testid="target" width="120" height="40"></rect>
              </svg>
            {:else}
              <div data-testid="target">Swipe here</div>
            {/if}
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'mixed-axis-scroll'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport>
        <Drawer.Popup>
          <div data-testid="scroll" style="overflow: auto; width: 40px; height: 40px;">
            <div style="width: 120px; height: 120px;">Scrollable content</div>
          </div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'nested-child-snap'}
  <Drawer.Root open swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root open snapPoints={['100px', '200px']} swipeDirection="down">
            <Drawer.Portal>
              <Drawer.Viewport data-testid="child-viewport" {@attach attachViewportHeight}>
                <Drawer.Popup data-testid="child-popup" {@attach attachPopupMetrics}>
                  Child
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'no-popup'}
  <Drawer.Root open {onOpenChange}>
    <Drawer.Portal>
      <Drawer.Viewport data-testid="viewport" />
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'toggle-popup'}
  <Drawer.Root open {onOpenChange} snapPoints={['100px', '200px']} swipeDirection="down">
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        {#if showPopup}
          <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
        {/if}
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'prevent-unmount'}
  <Drawer.Root
    defaultOpen
    onOpenChange={(nextOpen, eventDetails) => {
      onOpenChange?.(nextOpen, eventDetails);
      if (!nextOpen) {
        eventDetails.preventUnmountOnClose();
      }
    }}
  >
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport data-testid="viewport">
        <Drawer.Popup data-testid="popup">
          <Drawer.Close>Close</Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'provider-progress'}
  <Drawer.Provider>
    <Drawer.Indent data-testid="indent" />
    <Drawer.Root open>
      <Drawer.Portal>
        <Drawer.Viewport data-testid="viewport">
          <Drawer.Popup data-testid="popup" {@attach attachPopupMetrics}>Drawer</Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
{:else if mode === 'phase-snap-progress'}
  <Drawer.Root open modal={false} snapPoints={['100px', '200px']} {snapPoint}>
    <Drawer.Portal>
      <Drawer.Backdrop data-testid="backdrop" />
      <Drawer.Viewport {@attach attachViewportHeight}>
        <DrawerViewportPhaseProbes
          mode="passive-update"
          value={snapPoint}
          {onLayoutEffect}
          {onPassiveEffect}
        />
        <Drawer.Popup {@attach attachPopupMetrics}>Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'phase-reopen-reset'}
  <Drawer.Root {open} modal={false}>
    <Drawer.Portal keepMounted>
      <Drawer.Viewport>
        <DrawerViewportPhaseProbes
          mode="passive-update"
          value={open}
          {onLayoutEffect}
          {onPassiveEffect}
        />
        <Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'phase-nested-close'}
  <Drawer.Root bind:open={() => true, () => {}} modal={false}>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup data-testid="parent-popup">
          <Drawer.Root bind:open={() => childOpen, () => {}} modal={false}>
            <Drawer.Portal keepMounted>
              <Drawer.Viewport>
                <DrawerViewportPhaseProbes
                  mode="passive-update"
                  value={childOpen}
                  {onLayoutEffect}
                  {onPassiveCleanup}
                />
                <Drawer.Popup>Child drawer</Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
            <DrawerViewportPhaseProbes mode="nested-progress-control" />
          </Drawer.Root>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{:else if mode === 'phase-teardown'}
  <Drawer.Provider>
    <Drawer.Indent data-testid="indent" />
    <DrawerViewportPhaseProbes mode="provider-state-control" />
    <Drawer.Root bind:open={() => true, () => {}} modal={false}>
      <Drawer.Portal>
        <Drawer.Backdrop data-testid="backdrop" />
        {#if showViewport}
          <Drawer.Viewport>
            <Drawer.Popup>Drawer</Drawer.Popup>
          </Drawer.Viewport>
          <DrawerViewportPhaseProbes
            mode="teardown-boundary"
            {onLayoutEffect}
            {onPassiveCleanup}
          />
        {/if}
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
{:else if mode === 'non-overflow-scroll'}
  <Drawer.Root open>
    <Drawer.Portal>
      <Drawer.Viewport>
        <Drawer.Popup>
          <div data-testid="scroll" style="overflow-y: auto;">Content</div>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
{/if}
