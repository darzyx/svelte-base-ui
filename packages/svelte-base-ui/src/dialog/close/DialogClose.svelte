<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useDialogRootContext } from '../root/DialogRootContext.svelte.js';
  import type { DialogCloseProps, DialogCloseState } from '../types.js';

  const closeMapping: StateAttributesMapping<DialogCloseState> = {
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  let {
    nativeButton = true,
    disabled = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DialogCloseProps = $props();

  const store = useDialogRootContext();

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived<DialogCloseState>({
    disabled,
  });

  const renderProps = $derived([
    {
      onclick(event: MouseEvent) {
        if (disabled || !store.open) return;
        store.setOpen(false, createChangeEventDetails(REASONS.closePress, event));
      },
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={closeMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
