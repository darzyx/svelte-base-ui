<script lang="ts">
  import { untrack } from 'svelte';
  import { createButton } from '../use-button/createButton.svelte.js';
  import { createCompositeRoot } from '../composite/index.js';

  interface Props {
    tag?: 'button' | 'span' | 'a' | 'div';
    native?: boolean;
    disabled?: boolean;
    focusableWhenDisabled?: boolean;
    tabIndex?: number;
    composite?: boolean;
    inCompositeRoot?: boolean;
    nestedNonNativeComposite?: boolean;
    formMode?: 'submit' | 'reset';
    onSubmit?: (e: SubmitEvent) => void;
    onReset?: (e: Event) => void;
    shadowInner?: boolean;
    buttonKey?: string;
    extraProps?: Record<string, any>;
    onPropsCapture?: (props: Record<PropertyKey, any>) => void;
    label?: string;
  }

  let {
    tag = 'button',
    native,
    disabled = false,
    focusableWhenDisabled,
    tabIndex,
    composite,
    inCompositeRoot = false,
    nestedNonNativeComposite = false,
    formMode,
    onSubmit,
    onReset,
    shadowInner = false,
    buttonKey = 'initial',
    extraProps = {},
    onPropsCapture,
    label = '',
  }: Props = $props();

  if (untrack(() => inCompositeRoot)) {
    createCompositeRoot();
  }

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => focusableWhenDisabled,
    tabIndex: () => tabIndex,
    native: () => (native !== undefined ? native : tag === 'button'),
    composite: () => composite,
  });

  const isNested = untrack(() => nestedNonNativeComposite);
  const outer = isNested
    ? createButton({ native: () => false, composite: () => true })
    : null;
  const inner = isNested
    ? createButton({ native: () => false, composite: () => true })
    : null;

  const computedProps = $derived.by(() => {
    const props =
      outer && inner
        ? outer.getButtonProps(inner.getButtonProps(extraProps))
        : button.getButtonProps(extraProps);
    onPropsCapture?.(props);
    return props;
  });

  function attachShadow(node: HTMLElement) {
    if (!shadowInner || node.shadowRoot) return;
    const shadowRoot = node.attachShadow({ mode: 'open' });
    const innerSpan = document.createElement('span');
    innerSpan.tabIndex = 0;
    shadowRoot.appendChild(innerSpan);
  }
</script>

{#snippet control()}
  {#key buttonKey}
    {#if tag === 'button'}
      <button {...computedProps} {@attach button.buttonAttachment}>{label}</button>
    {:else if tag === 'span'}
      <span
        {...computedProps}
        {@attach button.buttonAttachment}
        {@attach attachShadow}
      >{label}</span>
    {:else if tag === 'a'}
      <a href="#test" {...computedProps} {@attach button.buttonAttachment}>{label}</a>
    {:else}
      <div {...computedProps} {@attach button.buttonAttachment}>{label}</div>
    {/if}
  {/key}
{/snippet}

{#if formMode}
  <form onsubmit={onSubmit} onreset={onReset}>
    {@render control()}
  </form>
{:else}
  {@render control()}
{/if}
