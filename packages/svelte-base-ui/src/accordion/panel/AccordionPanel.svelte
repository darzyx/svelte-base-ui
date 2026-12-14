<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useCollapsibleRootContext } from '../../collapsible/root/CollapsibleRootContext.svelte.js';
  import { createCollapsiblePanel } from '../../collapsible/panel/createCollapsiblePanel.svelte.js';
  import { resolveStyleProp } from '../../utils/style.js';
  import { isDev } from '../../utils/env.js';
  import { warn } from '../../utils/log.js';
  import { useAccordionRootContext } from '../root/AccordionRootContext.svelte.js';
  import { useAccordionItemContext } from '../item/AccordionItemContext.svelte.js';
  import { accordionStateAttributesMapping } from '../item/stateAttributesMapping.js';
  import type { AccordionPanelProps, AccordionPanelState } from '../types.js';

  let {
    hiddenUntilFound: hiddenUntilFoundProp,
    keepMounted: keepMountedProp,
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: AccordionPanelProps = $props();

  const accordionRoot = useAccordionRootContext();
  const collapsible = useCollapsibleRootContext();
  const item = useAccordionItemContext();

  const hiddenUntilFound = $derived(hiddenUntilFoundProp ?? accordionRoot.hiddenUntilFound);
  const keepMounted = $derived(keepMountedProp ?? accordionRoot.keepMounted);
  const registeredId = $derived(idProp || undefined);
  const id = $derived(idProp ?? collapsible.defaultPanelId);

  if (isDev()) {
    $effect(() => {
      if (keepMountedProp === false && hiddenUntilFound) {
        warn(
          'The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.',
        );
      }
    });
  }

  $effect.pre(() => {
    const reg = registeredId;
    collapsible.setPanelIdState((currentId) => reg ?? (currentId === null ? undefined : currentId));
    return () => {
      collapsible.setPanelIdState((currentId) => (currentId === reg ? null : currentId));
    };
  });

  let panelEl = $state.raw<HTMLDivElement | null>(null);

  const panel = createCollapsiblePanel({
    getElement: () => panelEl,
    getHiddenUntilFound: () => hiddenUntilFound,
    getId: () => id,
    getKeepMounted: () => keepMounted,
    getMounted: () => collapsible.mounted,
    getOpen: () => collapsible.open,
    getTransitionStatus: () => collapsible.transitionStatus,
    setMounted: collapsible.setMounted,
    setOpen: collapsible.setOpen,
    onOpenChange: collapsible.onOpenChange,
  });

  const componentState = $derived<AccordionPanelState>({
    ...item.state,
    transitionStatus: panel.transitionStatus,
  });

  const resolvedUserStyle = $derived(resolveStyleProp(styleProp, componentState));

  const renderProps = $derived([
    panel.props,
    {
      'aria-labelledby': item.triggerId,
      role: 'region',
      style: {
        '--accordion-panel-height': panel.height === undefined ? 'auto' : `${panel.height}px`,
        '--accordion-panel-width': panel.width === undefined ? 'auto' : `${panel.width}px`,
      },
    },
    restProps,
    resolvedUserStyle ? { style: resolvedUserStyle } : undefined,
    panel.shouldPreventOpenAnimation ? { style: { animationName: 'none' } } : undefined,
  ]);
</script>

<Render
  defaultTagName="div"
  enabled={panel.shouldRender}
  {render}
  state={componentState}
  stateAttributesMapping={accordionStateAttributesMapping}
  class={classProp}
  bind:ref
  onRef={(node) => {
    panelEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
