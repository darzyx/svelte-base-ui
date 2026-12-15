<script lang="ts">
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    createClick,
    createDismiss,
    createHoverFloatingInteraction,
    createHoverReferenceInteraction,
    type InteractionType,
  } from '../index.js';

  interface Props {
    scenario:
      | 'disabled-true-to-false'
      | 'disabled-false'
      | 'keep-mounted'
      | 'return-resolver-true'
      | 'explicit-return'
      | 'keep-mounted-modality'
      | 'empty-pointer-type'
      | 'reopen-on-close'
      | 'clear-outside-pointer'
      | 'portal-non-modal'
      | 'portal-siblings'
      | 'portal-aria-owns'
      | 'portal-owner-role'
      | 'restore-focus'
      | 'trapped-combobox'
      | 'untrapped-combobox'
      | 'last-connected'
      | 'wrapper-floating-props'
      | 'modal-combobox-tabout'
      | 'hover-no-return'
      | 'hover-aria-hidden'
      | 'tabindex-no-focusable'
      | 'tabindex-downgrade'
      | 'tabindex-listbox'
      | 'tabindex-manual'
      | 'non-modal-tab-forth';
    explicitReturnFocus?: boolean;
    restoreFocus?: boolean;
    hasTabbableContent?: boolean;
    finalFocus?: (closeType: InteractionType) => boolean;
    onReadInsideTreeReady?: (reader: () => boolean) => void;
  }

  let {
    scenario,
    explicitReturnFocus = true,
    restoreFocus = true,
    hasTabbableContent = false,
    finalFocus,
    onReadInsideTreeReady,
  }: Props = $props();

  let open = $state(false);
  let disabled = $state(false);
  let reopenOnClose = $state(false);
  let removed = $state(false);
  let drawerOpen = $state(false);

  $effect.pre(() => {
    if (scenario === 'disabled-true-to-false') {
      disabled = true;
    } else if (scenario === 'empty-pointer-type' || scenario === 'tabindex-downgrade') {
      open = true;
    }
  });

  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);
  let twoEl = $state.raw<HTMLButtonElement | null>(null);
  let drawerFloatingEl = $state.raw<HTMLElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      open = next;
    },
  });

  const drawerStore = new FloatingRootStore({
    open: () => drawerOpen,
    onOpenChange(next) {
      drawerOpen = next;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
    drawerStore.setFloatingElement(drawerFloatingEl);
  });

  $effect(() => {
    onReadInsideTreeReady?.(() => Boolean(rootStore.context.dataRef.current.insideReactTree));
  });

  $effect(() => {
    if (scenario === 'reopen-on-close' && !open && reopenOnClose) {
      reopenOnClose = false;
      open = true;
    }
  });

  const needsClick = $derived(
    scenario === 'disabled-false' ||
      scenario === 'keep-mounted' ||
      scenario === 'keep-mounted-modality' ||
      scenario === 'empty-pointer-type' ||
      scenario === 'reopen-on-close' ||
      scenario === 'clear-outside-pointer' ||
      scenario === 'restore-focus' ||
      scenario === 'trapped-combobox' ||
      scenario === 'untrapped-combobox' ||
      scenario === 'last-connected' ||
      scenario === 'modal-combobox-tabout' ||
      scenario === 'tabindex-listbox' ||
      scenario === 'non-modal-tab-forth',
  );
  const needsDismiss = $derived(
    scenario === 'keep-mounted' ||
      scenario === 'keep-mounted-modality' ||
      scenario === 'reopen-on-close' ||
      scenario === 'clear-outside-pointer' ||
      scenario === 'trapped-combobox' ||
      scenario === 'untrapped-combobox' ||
      scenario === 'last-connected',
  );
  const needsHover = $derived(scenario === 'hover-no-return' || scenario === 'hover-aria-hidden');

  const click = createClick(rootStore, { enabled: () => needsClick });
  const dismiss = createDismiss(rootStore, { enabled: () => needsDismiss });
  const hoverRef = createHoverReferenceInteraction(rootStore, {
    enabled: () => needsHover,
    getTriggerElement: () => refEl,
  });
  createHoverFloatingInteraction(rootStore, { enabled: () => needsHover });
  const drawerDismiss = createDismiss(drawerStore, {
    enabled: () => scenario === 'last-connected',
  });

  const refProps = $derived(
    mergeProps(click().reference ?? {}, dismiss().reference ?? {}, hoverRef() ?? {}),
  );
  const floatProps = $derived(mergeProps(click().floating ?? {}, dismiss().floating ?? {}));
  const drawerFloatProps = $derived(drawerDismiss().floating ?? {});
</script>

{#if scenario === 'disabled-true-to-false'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = !open)}
  ></button>
  <button data-testid="toggle" aria-label="toggle" onclick={() => (disabled = !disabled)}></button>
  {#if open}
    <FloatingFocusManager context={rootStore} {disabled}>
      <div bind:this={floatingEl} data-testid="floating" role="dialog"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'disabled-false'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <button data-testid="toggle" aria-label="toggle" onclick={() => (disabled = !disabled)}></button>
  {#if open}
    <FloatingFocusManager context={rootStore} {disabled}>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        bind:this={floatingEl}
        data-testid="floating"
        tabindex={-1}
        data-base-ui-focusable=""
        {...floatProps}
      ></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'keep-mounted'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <FloatingFocusManager context={rootStore} disabled={!open} modal={false}>
    <div bind:this={floatingEl} data-testid="floating" {...floatProps}>
      <button data-testid="child" aria-label="child"></button>
    </div>
  </FloatingFocusManager>
  <button data-testid="after" aria-label="after"></button>
{:else if scenario === 'return-resolver-true'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  <button data-testid="close" aria-label="close" onclick={() => (open = false)}></button>
  {#if open}
    <FloatingFocusManager context={rootStore} returnFocus={() => true}>
      <div bind:this={floatingEl}>
        <button data-testid="child" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'explicit-return'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  <button data-testid="close" aria-label="close" onclick={() => (open = false)}></button>
  {#if open}
    <FloatingFocusManager context={rootStore} {explicitReturnFocus} modal={false}>
      <div bind:this={floatingEl}>
        <button data-testid="child" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'keep-mounted-modality'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <button data-testid="controlled-open" aria-label="open" onclick={() => (open = true)}></button>
  <button data-testid="controlled-close" aria-label="close" onclick={() => (open = false)}></button>
  <FloatingPortal>
    <FloatingFocusManager context={rootStore} disabled={!open} returnFocus={finalFocus}>
      <div bind:this={floatingEl} {...floatProps}>
        <button data-testid="child" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  </FloatingPortal>
{:else if scenario === 'empty-pointer-type'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <FloatingPortal>
    {#if open}
      <FloatingFocusManager context={rootStore} returnFocus={finalFocus}>
        <div bind:this={floatingEl} {...floatProps}>
          <button data-testid="child" aria-label="child"></button>
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingPortal>
{:else if scenario === 'reopen-on-close'}
  <span data-testid="open-state">{String(open)}</span>
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <button data-testid="reopen-on-close" aria-label="reopen" onclick={() => (reopenOnClose = true)}
  ></button>
  <FloatingPortal>
    <FloatingFocusManager context={rootStore} disabled={!open}>
      <div bind:this={floatingEl} {...floatProps}>
        <button data-testid="child" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  </FloatingPortal>
{:else if scenario === 'clear-outside-pointer'}
  <span data-testid="open-state">{String(open)}</span>
  <button data-testid="before" aria-label="before"></button>
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  <FloatingPortal>
    <FloatingFocusManager context={rootStore} disabled={!open} modal={false}>
      <div bind:this={floatingEl} data-testid="floating" {...floatProps}>
        <button data-testid="child" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  </FloatingPortal>
  <button data-testid="after" aria-label="after"></button>
{:else if scenario === 'portal-non-modal'}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <span tabindex={0} data-testid="first"></span>
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  <FloatingPortal>
    {#if open}
      <FloatingFocusManager context={rootStore} modal={false}>
        <div data-testid="floating" bind:this={floatingEl}>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <span tabindex={0} data-testid="inside"></span>
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingPortal>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <span tabindex={0} data-testid="last"></span>
{:else if scenario === 'portal-siblings'}
  <div data-testid="reference-wrapper">
    <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
    ></button>
    <span data-testid="reference-sibling-1"></span>
    <span data-testid="reference-sibling-2"></span>
  </div>
  <FloatingPortal>
    {#if open}
      <FloatingFocusManager context={rootStore} modal={false}>
        <div data-testid="floating" bind:this={floatingEl}>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <span tabindex={0} data-testid="inside"></span>
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingPortal>
{:else if scenario === 'portal-aria-owns' || scenario === 'portal-owner-role'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  <FloatingPortal portalOwnerRole={scenario === 'portal-owner-role' ? 'group' : undefined}>
    {#if open}
      <FloatingFocusManager context={rootStore} modal={false}>
        <div data-testid="floating" bind:this={floatingEl}>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <span tabindex={0} data-testid="inside"></span>
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingPortal>
{:else if scenario === 'restore-focus'}
  <button onclick={() => (removed = true)}>remove</button>
  <button bind:this={refEl} {...refProps} data-testid="reference" aria-label="ref"></button>
  {#if open}
    <FloatingFocusManager context={rootStore} {restoreFocus} initialFocus={() => twoEl}>
      <div bind:this={floatingEl} {...floatProps} data-testid="floating">
        <button>one</button>
        {#if !removed}
          <button bind:this={twoEl}>two</button>
        {/if}
        <button>three</button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'trapped-combobox'}
  <div class="App">
    <input
      bind:this={refEl}
      {...refProps}
      data-testid="input"
      role="combobox"
      aria-expanded={open}
      aria-controls={open ? 'floating' : undefined}
    />
    {#if open}
      <FloatingFocusManager context={rootStore}>
        <div id="floating" role="listbox" bind:this={floatingEl} {...floatProps}>
          <button>one</button>
          <button>two</button>
        </div>
      </FloatingFocusManager>
    {/if}
  </div>
{:else if scenario === 'untrapped-combobox'}
  <input
    bind:this={refEl}
    {...refProps}
    data-testid="input"
    role="combobox"
    aria-expanded={open}
    aria-controls={open ? 'floating' : undefined}
  />
  {#if open}
    <FloatingPortal>
      <FloatingFocusManager context={rootStore} initialFocus={false} modal={false}>
        <div id="floating" role="listbox" bind:this={floatingEl} {...floatProps}>
          <button>one</button>
          <button>two</button>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
  <button>outside</button>
{:else if scenario === 'last-connected'}
  <button bind:this={refEl} data-testid="parent-reference" aria-label="parent" {...refProps}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div bind:this={floatingEl} {...floatProps}>
        Parent Floating
        <button
          data-testid="parent-floating-reference"
          aria-label="open-drawer"
          onclick={() => {
            drawerOpen = true;
            open = false;
          }}
        ></button>
      </div>
    </FloatingFocusManager>
  {/if}
  {#if drawerOpen}
    <FloatingFocusManager context={drawerStore}>
      <div bind:this={drawerFloatingEl} {...drawerFloatProps}>
        <button data-testid="child-reference" aria-label="child"></button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'wrapper-floating-props'}
  <button
    bind:this={refEl}
    aria-label="open"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={open ? 'floating' : undefined}
    onclick={() => (open = !open)}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div bind:this={floatingEl} data-testid="outer">
        <div
          id="floating"
          role="dialog"
          tabindex={-1}
          data-base-ui-focusable=""
          data-testid="inner"
        ></div>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'modal-combobox-tabout'}
  <input
    bind:this={refEl}
    {...refProps}
    data-testid="input"
    role="combobox"
    aria-expanded={open}
    aria-controls="cb-modal"
  />
  {#if open}
    <FloatingFocusManager context={rootStore} initialFocus={false} modal>
      <div id="cb-modal" bind:this={floatingEl} {...floatProps} data-testid="floating">
        <button tabindex={-1}>one</button>
      </div>
    </FloatingFocusManager>
  {/if}
  <button data-testid="after" aria-label="after"></button>
{:else if scenario === 'hover-no-return' || scenario === 'hover-aria-hidden'}
  <button bind:this={refEl} {...refProps} data-testid="reference" aria-label="ref"></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        bind:this={floatingEl}
        {...floatProps}
        tabindex={-1}
        data-base-ui-focusable=""
        data-testid="floating"
      ></div>
    </FloatingFocusManager>
  {/if}
  {#if scenario === 'hover-aria-hidden'}
    <button>outside</button>
  {/if}
{:else if scenario === 'tabindex-no-focusable'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore} initialFocus={false} modal={false}>
      <div bind:this={floatingEl} data-testid="floating" role="dialog"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'tabindex-downgrade'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl}></button>
  <FloatingFocusManager context={rootStore} initialFocus={false} modal={false}>
    <div bind:this={floatingEl} data-testid="floating" role="dialog">
      {#if hasTabbableContent}
        <button data-testid="inside" aria-label="inside"></button>
      {/if}
    </div>
  </FloatingFocusManager>
{:else if scenario === 'tabindex-listbox'}
  <button data-testid="reference" bind:this={refEl} {...refProps}> ref </button>
  {#if open}
    <FloatingFocusManager context={rootStore} initialFocus={false} modal={false}>
      <div
        bind:this={floatingEl}
        role="listbox"
        tabindex={-1}
        data-base-ui-focusable=""
        data-testid="floating"
        {...floatProps}
      >
        floating
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'tabindex-manual'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} onclick={() => (open = true)}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div bind:this={floatingEl} data-testid="floating" role="dialog"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'non-modal-tab-forth'}
  <button data-testid="reference" aria-label="ref" bind:this={refEl} {...refProps}></button>
  {#if open}
    <FloatingPortal>
      <FloatingFocusManager context={rootStore} modal={false}>
        <div bind:this={floatingEl} data-testid="floating" role="dialog" {...floatProps}>
          <button data-testid="inner">inner</button>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
{/if}
