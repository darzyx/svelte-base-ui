<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { tabsStateAttributesMapping } from '../root/stateAttributesMapping.js';
  import { useTabsRootContext } from '../root/TabsRootContext.svelte.js';
  import type { TabsPanelProps, TabsPanelState } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<TabsPanelState> = {
    ...tabsStateAttributesMapping,
    ...transitionStatusMapping,
  };

  let {
    value,
    keepMounted = false,
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: TabsPanelProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const root = useTabsRootContext();
  const open = $derived(Object.is(value, root.value));
  const transition = createTransitionStatus(() => open);
  const hidden = $derived(!transition.mounted);

  let panelEl = $state.raw<HTMLDivElement | null>(null);

  createOpenChangeComplete({
    open: () => open,
    getElement: () => panelEl,
    onComplete: () => {
      if (!open) {
        transition.setMounted(false);
      }
    },
  });

  $effect.pre(() => {
    if (hidden && !keepMounted) {
      return undefined;
    }
    return root.registerMountedTabPanel(value, id);
  });

  const panelAttachment: Attachment<HTMLDivElement> = (node) => {
    untrack(() => {
      panelEl = node;
    });
    const unregister = root.registerPanelElement(node);
    return () => {
      unregister();
      untrack(() => {
        if (panelEl === node) {
          panelEl = null;
        }
      });
    };
  };

  const correspondingTabId = $derived(root.getTabIdByPanelValue(value));
  const index = $derived(root.getPanelIndex(panelEl));

  const componentState = $derived<TabsPanelState>({
    hidden,
    orientation: root.orientation,
    tabActivationDirection: root.tabActivationDirection,
    transitionStatus: transition.transitionStatus,
  });

  const shouldRender = $derived(keepMounted || transition.mounted);

  const renderProps = $derived([
    {
      'aria-labelledby': correspondingTabId,
      hidden,
      id,
      role: 'tabpanel',
      tabindex: open ? 0 : -1,
      inert: inertValue(!open),
      'data-index': index,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  enabled={shouldRender}
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={panelAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
