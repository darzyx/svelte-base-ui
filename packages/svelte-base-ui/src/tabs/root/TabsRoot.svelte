<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { CompositeMetadata } from '../../internals/composite/index.js';
  import { tabsStateAttributesMapping } from './stateAttributesMapping.js';
  import { setTabsRootContext } from './TabsRootContext.svelte.js';
  import type {
    TabsRootChangeEventDetails,
    TabsRootChangeEventReason,
    TabsRootProps,
    TabsRootState,
    TabsTabActivationDirection,
    TabsTabMetadata,
    TabsTabValue,
  } from '../types.js';

  let {
    defaultValue: rawDefaultValue,
    onValueChange: onValueChangeProp,
    orientation = 'horizontal',
    value = $bindable<TabsTabValue | undefined>(),
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: TabsRootProps = $props();

  const isInitiallyControlled = untrack(() => value !== undefined);
  const hasExplicitDefaultValueProp = untrack(() => rawDefaultValue !== undefined);
  const defaultValueProp = $derived(rawDefaultValue === undefined ? 0 : rawDefaultValue);
  const initialDefaultValue = untrack(() => defaultValueProp);

  const valueState = createControllableState<TabsTabValue>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValueProp,
    name: 'Tabs',
    state: 'value',
  });

  let tabMap = $state.raw(new Map<HTMLElement, CompositeMetadata<TabsTabMetadata>>());
  const mountedTabPanelsBacking = new Map<TabsTabValue, string>();
  let mountedTabPanels = $state.raw(new Map<TabsTabValue, string>());
  let lastKnownTabElement: HTMLElement | undefined = undefined;

  let previousValue = $state.raw<TabsTabValue>(untrack(() => valueState.current));
  let committedTabActivationDirection = $state<TabsTabActivationDirection>('none');

  function findTabElement(
    map: Map<HTMLElement, CompositeMetadata<TabsTabMetadata>>,
    targetValue: TabsTabValue,
  ): HTMLElement | null {
    for (const [el, meta] of map.entries()) {
      if (Object.is(targetValue, meta.value)) {
        return el;
      }
    }
    return null;
  }

  function computeActivationDirection(
    oldValue: TabsTabValue | null,
    newValue: TabsTabValue | null,
  ): TabsTabActivationDirection {
    if (oldValue == null || newValue == null) {
      return 'none';
    }

    const [posProp, backward, forward] =
      orientation === 'horizontal'
        ? (['left', 'left', 'right'] as const)
        : (['top', 'up', 'down'] as const);

    const oldTab = findTabElement(tabMap, oldValue);
    const newTab = findTabElement(tabMap, newValue);

    if (oldTab == null || newTab == null) {
      if (
        oldTab !== newTab &&
        (typeof oldValue === 'number' || typeof oldValue === 'string') &&
        typeof oldValue === typeof newValue
      ) {
        return newValue > oldValue ? forward : backward;
      }
      return 'none';
    }

    const oldPos = oldTab.getBoundingClientRect()[posProp];
    const newPos = newTab.getBoundingClientRect()[posProp];

    if (newPos < oldPos) return backward;
    if (newPos > oldPos) return forward;
    return 'none';
  }

  const activationState = $derived.by(() => {
    const current = valueState.current;
    if (!Object.is(previousValue, current)) {
      const dir = computeActivationDirection(previousValue, current);
      const incomplete =
        previousValue != null && current != null && findTabElement(tabMap, current) == null;
      return {
        direction: dir,
        nextPreviousValue: incomplete ? previousValue : current,
      };
    }
    return {
      direction: committedTabActivationDirection,
      nextPreviousValue: previousValue,
    };
  });

  const tabActivationDirection = $derived(activationState.direction);

  // Sync activation direction state after value changes
  $effect.pre(() => {
    const nextPrev = activationState.nextPreviousValue;
    const nextDir = activationState.direction;
    if (!Object.is(previousValue, nextPrev) || committedTabActivationDirection !== nextDir) {
      previousValue = nextPrev;
      committedTabActivationDirection = nextDir;
    }
  });

  function onValueChange(newValue: TabsTabValue, eventDetails: TabsRootChangeEventDetails): void {
    const dir = computeActivationDirection(valueState.current, newValue);
    eventDetails.activationDirection = dir;

    onValueChangeProp?.(newValue, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }

    valueState.set(newValue);
  }

  function notifyAutomaticValueChange(
    nextValue: TabsTabValue,
    reason: TabsRootChangeEventReason,
  ): void {
    onValueChangeProp?.(
      nextValue,
      createChangeEventDetails(reason, undefined, undefined, {
        activationDirection: 'none',
      }),
    );
  }

  const selectedTabMetadata = $derived.by(() => {
    const current = valueState.current;
    for (const meta of tabMap.values()) {
      if (Object.is(meta.value, current)) {
        return meta;
      }
    }
    return undefined;
  });

  const firstEnabledTabValue = $derived.by(() => {
    for (const meta of tabMap.values()) {
      if (!meta.disabled) {
        return meta.value;
      }
    }
    return undefined;
  });

  let shouldNotifyInitialValueChange = !hasExplicitDefaultValueProp;
  let shouldHonorDisabledDefault = hasExplicitDefaultValueProp;
  let didRegisterTabs = false;

  // Automatic fallback in uncontrolled mode when selected tab is disabled or missing
  $effect.pre(() => {
    if (isInitiallyControlled) {
      return;
    }

    const current = valueState.current;

    function commitAutomaticValueChange(
      fallbackValue: TabsTabValue,
      fallbackReason: TabsRootChangeEventReason,
    ): void {
      valueState.set(fallbackValue);
      previousValue = fallbackValue;
      committedTabActivationDirection = 'none';
      notifyAutomaticValueChange(fallbackValue, fallbackReason);
      shouldNotifyInitialValueChange = false;
    }

    if (tabMap.size === 0) {
      if (didRegisterTabs && current !== null && !lastKnownTabElement?.isConnected) {
        commitAutomaticValueChange(null, REASONS.missing);
      }
      return;
    }

    didRegisterTabs = true;
    lastKnownTabElement = tabMap.keys().next().value;

    const selectionIsDisabled = Boolean(selectedTabMetadata?.disabled);
    const selectionIsMissing = selectedTabMetadata == null && current !== null;

    if (!selectionIsDisabled && Object.is(current, initialDefaultValue)) {
      shouldHonorDisabledDefault = false;
    }

    if (
      shouldHonorDisabledDefault &&
      selectionIsDisabled &&
      Object.is(current, initialDefaultValue)
    ) {
      return;
    }

    if (selectionIsDisabled || selectionIsMissing) {
      const fallbackValue = firstEnabledTabValue ?? null;
      if (Object.is(current, fallbackValue)) {
        shouldNotifyInitialValueChange = false;
        return;
      }

      let fallbackReason: TabsRootChangeEventReason = REASONS.missing;
      if (shouldNotifyInitialValueChange) {
        fallbackReason = REASONS.initial;
      } else if (selectionIsDisabled) {
        fallbackReason = REASONS.disabled;
      }

      commitAutomaticValueChange(fallbackValue, fallbackReason);
      return;
    }

    if (shouldNotifyInitialValueChange && selectedTabMetadata != null) {
      notifyAutomaticValueChange(current, REASONS.initial);
      shouldNotifyInitialValueChange = false;
    }
  });

  function registerMountedTabPanel(panelValue: TabsTabValue, panelId: string): () => void {
    mountedTabPanelsBacking.set(panelValue, panelId);
    untrack(() => {
      mountedTabPanels = new Map(mountedTabPanelsBacking);
    });
    return () => {
      if (mountedTabPanelsBacking.get(panelValue) !== panelId) {
        return;
      }
      mountedTabPanelsBacking.delete(panelValue);
      untrack(() => {
        mountedTabPanels = new Map(mountedTabPanelsBacking);
      });
    };
  }

  const panelSet = new Set<HTMLElement>();
  let orderedPanels = $state.raw<HTMLElement[]>([]);

  function syncPanels(): void {
    orderedPanels = Array.from(panelSet).sort((a, b) => {
      if (a === b) return 0;
      const pos = a.compareDocumentPosition(b);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  function registerPanelElement(element: HTMLElement): () => void {
    untrack(() => {
      panelSet.add(element);
      syncPanels();
    });
    return () => {
      untrack(() => {
        panelSet.delete(element);
        syncPanels();
      });
    };
  }

  function getPanelIndex(element: HTMLElement | null): number {
    if (!element) return -1;
    return orderedPanels.indexOf(element);
  }

  setTabsRootContext({
    get value() {
      return valueState.current;
    },
    get orientation() {
      return orientation;
    },
    get tabActivationDirection() {
      return tabActivationDirection;
    },
    onValueChange,
    setTabMap(nextMap) {
      tabMap = nextMap;
    },
    getTabElementBySelectedValue(selectedVal) {
      return findTabElement(tabMap, selectedVal);
    },
    getTabIdByPanelValue(panelVal) {
      for (const meta of tabMap.values()) {
        if (Object.is(panelVal, meta.value)) {
          return meta.id;
        }
      }
      return undefined;
    },
    getTabPanelIdByValue(tabVal) {
      return mountedTabPanels.get(tabVal);
    },
    registerMountedTabPanel,
    registerPanelElement,
    getPanelIndex,
  });

  const componentState = $derived<TabsRootState>({
    orientation,
    tabActivationDirection,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={tabsStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
