<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { collapsibleOpenStateMapping } from '../../utils/collapsibleOpenStateMapping.js';
  import { resolveStyleProp } from '../../utils/style.js';
  import { isDev } from '../../utils/env.js';
  import { warn } from '../../utils/log.js';
  import { useCollapsibleRootContext } from '../root/CollapsibleRootContext.svelte.js';
  import { createCollapsiblePanel } from './createCollapsiblePanel.svelte.js';
  import type { CollapsiblePanelProps, CollapsiblePanelState } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<CollapsiblePanelState> = {
    ...collapsibleOpenStateMapping,
    ...transitionStatusMapping,
  };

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
  }: CollapsiblePanelProps = $props();

  if (isDev()) {
    $effect(() => {
      if (hiddenUntilFoundProp && keepMountedProp === false) {
        warn(
          'The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.',
        );
      }
    });
  }

  const root = useCollapsibleRootContext();
  const hiddenUntilFound = $derived(hiddenUntilFoundProp ?? false);
  const keepMounted = $derived(keepMountedProp ?? false);
  const registeredId = $derived(idProp || undefined);
  const id = $derived(registeredId ?? root.defaultPanelId);

  $effect.pre(() => {
    const reg = registeredId;
    root.setPanelIdState((currentId) => reg ?? (currentId === null ? undefined : currentId));
    return () => {
      root.setPanelIdState((currentId) => (currentId === reg ? null : currentId));
    };
  });

  let panelEl = $state.raw<HTMLDivElement | null>(null);

  const panel = createCollapsiblePanel({
    getElement: () => panelEl,
    getHiddenUntilFound: () => hiddenUntilFound,
    getId: () => id,
    getKeepMounted: () => keepMounted,
    getMounted: () => root.mounted,
    getOpen: () => root.open,
    getTransitionStatus: () => root.transitionStatus,
    setMounted: root.setMounted,
    setOpen: root.setOpen,
    onOpenChange: root.onOpenChange,
  });

  const componentState = $derived<CollapsiblePanelState>({
    ...root.state,
    transitionStatus: panel.transitionStatus,
  });

  const resolvedUserStyle = $derived(resolveStyleProp(styleProp, componentState));

  const renderProps = $derived([
    panel.props,
    {
      style: {
        '--collapsible-panel-height': panel.height === undefined ? 'auto' : `${panel.height}px`,
        '--collapsible-panel-width': panel.width === undefined ? 'auto' : `${panel.width}px`,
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
  {stateAttributesMapping}
  class={classProp}
  bind:ref
  onRef={(node) => {
    panelEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
