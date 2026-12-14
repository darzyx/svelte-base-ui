<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { collapsibleOpenStateMapping } from '../../utils/collapsibleOpenStateMapping.js';
  import { createCollapsibleRoot } from './createCollapsibleRoot.svelte.js';
  import { setCollapsibleRootContext } from './CollapsibleRootContext.svelte.js';
  import type { CollapsibleRootProps, CollapsibleRootState } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<CollapsibleRootState> = {
    ...collapsibleOpenStateMapping,
    ...transitionStatusMapping,
  };

  let {
    defaultOpen = false,
    disabled = false,
    onOpenChange,
    open = $bindable<boolean | undefined>(),
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: CollapsibleRootProps = $props();

  const defaultPanelId = $props.id();

  const collapsible = createCollapsibleRoot({
    open: () => open,
    onOpenPropWrite: (next) => {
      open = next;
    },
    defaultOpen: () => Boolean(defaultOpen),
    disabled: () => Boolean(disabled),
    defaultPanelId,
    onOpenChange: (nextOpen, details) => onOpenChange?.(nextOpen, details),
  });

  setCollapsibleRootContext(collapsible);
</script>

<Render
  defaultTagName="div"
  {render}
  state={collapsible.state}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
