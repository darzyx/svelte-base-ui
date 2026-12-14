<script lang="ts">
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    createClick,
    createDismiss,
    type InitialFocusProp,
    type ReturnFocusProp,
  } from '../index.js';

  interface Props {
    scenario?:
      | 'basic'
      | 'autofocus'
      | 'radio'
      | 'mousedown'
      | 'return-ref'
      | 'remove-ref'
      | 'outside-press'
      | 'change-ref'
      | 'falsy-return'
      | 'nested-trigger'
      | 'combobox-non-modal'
      | 'fallback-no-tabbable'
      | 'aria-hidden'
      | 'inside-elements'
      | 'non-modal-inert'
      | 'non-modal-siblings';
    initialFocus?: 'two' | boolean;
    returnFocus?: ReturnFocusProp;
    modal?: boolean;
    closeOnFocusOut?: boolean;
    useSecond?: boolean;
  }

  let {
    scenario = 'basic',
    initialFocus = true,
    returnFocus = true,
    modal = true,
    closeOnFocusOut = true,
    useSecond = false,
  }: Props = $props();

  let open = $state(false);
  let removed = $state(false);
  let refEl = $state.raw<HTMLElement | null>(null);
  let firstRefEl = $state.raw<HTMLElement | null>(null);
  let secondRefEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);
  let twoEl = $state.raw<HTMLButtonElement | null>(null);
  let focusTargetEl = $state.raw<HTMLInputElement | null>(null);
  let dismissEl = $state.raw<HTMLButtonElement | null>(null);

  $effect.pre(() => {
    if (scenario === 'fallback-no-tabbable') {
      open = true;
    }
  });

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      open = next;
    },
  });

  $effect(() => {
    if (scenario === 'change-ref') {
      rootStore.setReferenceElement(useSecond ? secondRefEl : firstRefEl);
    } else {
      rootStore.setReferenceElement(refEl);
    }
    rootStore.setFloatingElement(floatingEl);
  });

  const click = createClick(rootStore, {
    enabled: () =>
      scenario === 'mousedown' ||
      scenario === 'remove-ref' ||
      scenario === 'outside-press' ||
      scenario === 'change-ref' ||
      scenario === 'falsy-return',
    event: () => (scenario === 'mousedown' ? 'mousedown' : 'click'),
  });

  const dismiss = createDismiss(rootStore, {
    enabled: () => scenario === 'outside-press',
  });

  const refProps = $derived(mergeProps(click().reference ?? {}, dismiss().reference ?? {}));
  const floatProps = $derived(mergeProps(click().floating ?? {}, dismiss().floating ?? {}));

  const resolvedInitialFocus = $derived<InitialFocusProp>(
    initialFocus === 'two' ? () => twoEl : initialFocus,
  );
  const resolvedReturnFocus = $derived<ReturnFocusProp>(
    scenario === 'return-ref'
      ? () => focusTargetEl
      : scenario === 'falsy-return'
        ? () => undefined
        : returnFocus,
  );
</script>

{#if scenario === 'basic' || scenario === 'autofocus'}
  <button
    data-testid="reference"
    aria-label="reference"
    bind:this={refEl}
    onclick={() => (open = !open)}
  ></button>
  {#if open}
    <FloatingFocusManager
      context={rootStore}
      initialFocus={resolvedInitialFocus}
      returnFocus={resolvedReturnFocus}
      {modal}
      {closeOnFocusOut}
    >
      <div role="dialog" bind:this={floatingEl} data-testid="floating">
        <button data-testid="one">close</button>
        <button data-testid="two" bind:this={twoEl}>confirm</button>
        <button data-testid="three" onclick={() => (open = false)}>x</button>
        {#if scenario === 'autofocus'}
          <!-- svelte-ignore a11y_autofocus -->
          <input autofocus data-testid="input" {@attach (node) => node.focus()} />
        {/if}
      </div>
    </FloatingFocusManager>
  {/if}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div tabindex={0} data-testid="last">outside</div>
{:else if scenario === 'radio'}
  <button
    data-testid="reference"
    aria-label="reference"
    bind:this={refEl}
    onclick={() => (open = !open)}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div role="dialog" bind:this={floatingEl}>
        <input type="radio" name="group" data-testid="radio-one" />
        <input type="radio" name="group" checked data-testid="radio-two" />
        <button data-testid="after-radio">after</button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'mousedown'}
  <button data-testid="reference" aria-label="reference" bind:this={refEl} {...refProps}></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div role="dialog" bind:this={floatingEl} {...floatProps}>
        <button data-testid="one">close</button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'return-ref'}
  <div>
    <input />
    <input data-testid="focus-target" bind:this={focusTargetEl} />
    <input />
    <button
      data-testid="reference"
      aria-label="reference"
      bind:this={refEl}
      onclick={() => (open = !open)}
    ></button>
    {#if open}
      <FloatingFocusManager context={rootStore} returnFocus={resolvedReturnFocus}>
        <div role="dialog" bind:this={floatingEl} data-testid="floating">
          <button data-testid="one">close</button>
          <button data-testid="two">confirm</button>
          <button data-testid="three" onclick={() => (open = false)}>x</button>
        </div>
      </FloatingFocusManager>
    {/if}
  </div>
{:else if scenario === 'remove-ref'}
  {#if !removed}
    <button
      bind:this={refEl}
      {...refProps}
      data-testid="reference"
      aria-label="reference"
    ></button>
  {/if}
  {#if open}
    <FloatingPortal>
      <FloatingFocusManager context={rootStore} {modal}>
        <div bind:this={floatingEl} {...floatProps}>
          <button
            data-testid="remove"
            onclick={() => {
              removed = true;
              open = false;
            }}
          >
            remove
          </button>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
  <button data-testid="fallback" aria-label="fallback"></button>
{:else if scenario === 'outside-press'}
  <button bind:this={refEl} {...refProps}>reference</button>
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
{:else if scenario === 'change-ref'}
  <button
    data-testid="first"
    aria-label="first"
    bind:this={firstRefEl}
    {...refProps}
  ></button>
  <button data-testid="second" aria-label="second" bind:this={secondRefEl}></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div bind:this={floatingEl} {...floatProps}>
        <button data-testid="child" aria-label="child"></button>
        <button data-testid="close" aria-label="close" onclick={() => (open = false)}></button>
      </div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'falsy-return'}
  <button data-testid="reference" aria-label="reference" bind:this={refEl} {...refProps}></button>
  <FloatingPortal>
    {#if open}
      <FloatingFocusManager context={rootStore} returnFocus={resolvedReturnFocus}>
        <div bind:this={floatingEl} {...floatProps}>
          <button data-testid="close" aria-label="close" onclick={() => (open = false)}></button>
        </div>
      </FloatingFocusManager>
    {/if}
  </FloatingPortal>
{:else if scenario === 'nested-trigger'}
  <button
    data-testid="reference"
    aria-label="reference"
    bind:this={refEl}
    onclick={() => (open = true)}
  ></button>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div role="dialog" bind:this={floatingEl} data-testid="floating">
        <button data-base-ui-click-trigger="" data-testid="nested-trigger" aria-label="nested"></button>
      </div>
    </FloatingFocusManager>
  {/if}
  <button data-testid="last" aria-label="last"></button>
{:else if scenario === 'combobox-non-modal'}
  <input
    role="combobox"
    aria-expanded={open}
    aria-controls="cb-listbox"
    data-testid="reference"
    bind:this={refEl}
    onfocus={() => (open = true)}
  />
  <button data-testid="btn-1" aria-label="btn1"></button>
  <button data-testid="btn-2" aria-label="btn2"></button>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div id="cb-listbox" role="listbox" bind:this={floatingEl} data-testid="floating"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'fallback-no-tabbable'}
  <button data-testid="reference" aria-label="reference" bind:this={refEl}></button>
  <FloatingFocusManager context={rootStore} modal>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div bind:this={floatingEl} data-testid="floating" tabindex={-1}></div>
  </FloatingFocusManager>
{:else if scenario === 'aria-hidden'}
  <input data-testid="reference" bind:this={refEl} onclick={() => (open = !open)} />
  <div data-testid="outside-wrapper">
    <div data-testid="aria-live" aria-live="polite"></div>
    <button data-testid="btn-1" aria-label="btn1"></button>
    <button data-testid="btn-2" aria-label="btn2"></button>
  </div>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div bind:this={floatingEl} data-testid="floating"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'inside-elements'}
  <input data-testid="reference" bind:this={refEl} onclick={() => (open = !open)} />
  <div data-testid="outside-wrapper">
    <button data-testid="outside-button" aria-label="outside"></button>
  </div>
  {#if open}
    <FloatingFocusManager context={rootStore} getInsideElements={() => [dismissEl]}>
      <div bind:this={floatingEl} data-testid="floating"></div>
      <button bind:this={dismissEl} data-testid="dismiss" aria-label="dismiss"></button>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'non-modal-inert'}
  <input data-testid="reference" bind:this={refEl} onclick={() => (open = !open)} />
  <div data-testid="outside-wrapper">
    <div data-testid="aria-live" aria-live="polite"></div>
    <button data-testid="btn-1" aria-label="btn1"></button>
    <button data-testid="btn-2" aria-label="btn2"></button>
  </div>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div role="listbox" bind:this={floatingEl} data-testid="floating"></div>
    </FloatingFocusManager>
  {/if}
{:else if scenario === 'non-modal-siblings'}
  <div data-testid="outside-wrapper">
    <input data-testid="reference" bind:this={refEl} onclick={() => (open = !open)} />
    <button data-testid="btn-1" aria-label="btn1"></button>
    <button data-testid="btn-2" aria-label="btn2"></button>
    <div data-testid="nested-wrapper">
      <button data-testid="nested-btn" aria-label="nested"></button>
    </div>
  </div>
  <div data-testid="outside-sibling"></div>
  {#if open}
    <FloatingFocusManager context={rootStore} modal={false}>
      <div role="listbox" bind:this={floatingEl} data-testid="floating"></div>
    </FloatingFocusManager>
  {/if}
{/if}
