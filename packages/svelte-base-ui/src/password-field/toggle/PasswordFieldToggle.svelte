<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { activeElement } from '../../utils/shadowDom.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { usePasswordFieldRootContext } from '../root/PasswordFieldRootContext.svelte.js';
  import { setPasswordFieldToggleContext } from './PasswordFieldToggleContext.svelte.js';
  import type { PasswordFieldToggleProps, PasswordFieldToggleState } from '../types.js';

  let {
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLButtonElement | null | undefined>(),
    children,
    ...restProps
  }: PasswordFieldToggleProps = $props();

  const root = usePasswordFieldRootContext();
  const disabled = $derived(root.state.disabled || disabledProp);

  setPasswordFieldToggleContext({
    get disabled() {
      return disabled;
    },
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived<PasswordFieldToggleState>({
    revealed: root.state.revealed,
    disabled,
  });

  function handleMouseDown(event: BaseUIEvent<MouseEvent>): void {
    const input = root.inputRef.current;
    if (event.button !== 0 || !input) {
      return;
    }

    if (activeElement(input) === input) {
      event.preventDefault();
    }
  }

  function handleClick(event: BaseUIEvent<MouseEvent>): void {
    root.requestRevealed(REASONS.none, event, event.currentTarget as Element);
  }

  const renderProps = $derived([
    {
      // A toggle button: `aria-pressed` is announced reliably on change, unlike a swapped
      // `aria-label` (which VoiceOver in particular often fails to re-announce).
      'aria-pressed': root.state.revealed,
      'aria-controls': root.inputId,
      // A pointer press on the toggle keeps focus (and the caret) on a focused input, so the
      // user can keep typing. Keyboard activation has no `mousedown` and focuses the toggle.
      onmousedown: handleMouseDown,
      onclick: handleClick,
    },
    restProps,
    getButtonProps,
    // `type` isn't part of the props, and a spread or untyped one is overridden too, so the
    // toggle doesn't submit a form.
    nativeButton ? { type: 'button' } : undefined,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
