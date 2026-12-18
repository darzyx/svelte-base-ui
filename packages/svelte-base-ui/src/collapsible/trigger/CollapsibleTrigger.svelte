<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { triggerOpenStateMapping } from '../../utils/collapsibleOpenStateMapping.js';
  import { useCollapsibleRootContext } from '../root/CollapsibleRootContext.svelte.js';
  import type { CollapsibleRootState, CollapsibleTriggerProps } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<CollapsibleRootState> = {
    ...triggerOpenStateMapping,
    ...transitionStatusMapping,
  };

  let {
    disabled: disabledProp,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: CollapsibleTriggerProps = $props();

  const root = useCollapsibleRootContext();
  const disabled = $derived(Boolean(disabledProp) || root.disabled);

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const componentState = $derived<CollapsibleRootState>({
    ...root.state,
    disabled,
  });

  const renderProps = $derived([
    {
      'aria-controls': root.open ? root.panelId : undefined,
      'aria-expanded': root.open,
      onclick: root.handleTrigger,
    },
    restProps,
    getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
