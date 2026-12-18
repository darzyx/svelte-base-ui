<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import { assertSelectFilterPart } from '../filter/SelectFilterState.svelte.js';
  import type { SelectClearProps, SelectClearState } from '../types.js';

  let {
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectClearProps = $props();

  const store = useSelectRootContext(true);
  const runtime = assertSelectFilterPart('Clear', store);

  const disabled = $derived(store!.disabled || disabledProp);
  const visible = $derived(runtime.displayedValue !== '');

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  function onmousedown(event: MouseEvent): void {
    // Avoid stealing focus from the input on pointer interaction.
    event.preventDefault();
  }

  function onclick(event: MouseEvent): void {
    const eventDetails = createChangeEventDetails(REASONS.clearPress, event);
    runtime.setValue('', eventDetails);
    runtime.focusOwner?.focus({ preventScroll: true });
  }

  const componentState = $derived<SelectClearState>({
    disabled,
  });

  const renderProps = $derived([
    {
      tabindex: -1,
      'aria-hidden': 'true' as const,
      onmousedown,
      onclick,
    },
    restProps,
    button.getButtonProps,
  ]);
</script>

{#if visible}
  <Render
    defaultTagName="button"
    {render}
    state={componentState}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={button.buttonAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
{/if}
