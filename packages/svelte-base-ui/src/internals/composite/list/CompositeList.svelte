<script lang="ts" generics="Metadata = any">
  import { untrack } from 'svelte';
  import type { CompositeMetadata } from '../CompositeRootContext.svelte.js';
  import {
    setCompositeListContext,
    type CompositeListProps,
    type CompositeListRefObject,
    type CompositeListRegistration,
  } from './CompositeListContext.svelte.js';

  interface CompositeListItem<TMetadata> {
    index: number;
    element: HTMLElement;
    registration: CompositeListRegistration<TMetadata>;
  }

  let { children, elementsRef, labelsRef, onMapChange }: CompositeListProps<Metadata> = $props();

  let mapTick = $state(0);

  const listeners = new Set<(map: Map<Element, CompositeMetadata<Metadata>>) => void>();
  const map = new Map<Element, CompositeListRegistration<Metadata>>();
  const nextIndexRef: CompositeListRefObject<number> = { current: 0 };

  let isDirty = false;
  let items: readonly CompositeListItem<Metadata>[] | null = null;
  let mutationObserver: MutationObserver | null = null;

  function scheduleMapUpdate(): void {
    if (isDirty) {
      return;
    }

    isDirty = true;
    mapTick += 1;
  }

  function register(node: Element, registration: CompositeListRegistration<Metadata>): void {
    map.set(node, registration);
    scheduleMapUpdate();
  }

  function unregister(node: Element): void {
    map.delete(node);
    scheduleMapUpdate();
  }

  function syncRefs(
    nextItems: readonly CompositeListItem<Metadata>[],
    targetElementsRef: CompositeListRefObject<Array<HTMLElement | null>> = elementsRef,
    targetLabelsRef: CompositeListRefObject<Array<string | null>> | undefined = labelsRef,
  ): Map<Element, CompositeMetadata<Metadata>> {
    const nextMap = new Map<Element, CompositeMetadata<Metadata>>();

    targetElementsRef.current.length = 0;
    if (targetLabelsRef) {
      targetLabelsRef.current.length = 0;
    }

    nextItems.forEach((item) => {
      nextMap.set(item.element, {
        ...(item.registration.metadata ?? ({} as Metadata)),
        index: item.index,
      });

      targetElementsRef.current[item.index] = item.element;

      if (targetLabelsRef) {
        targetLabelsRef.current[item.index] =
          item.registration.label !== undefined
            ? item.registration.label
            : (item.registration.textRef?.current?.textContent ?? item.element.textContent);
      }
    });

    nextIndexRef.current = targetElementsRef.current.length;

    return nextMap;
  }

  function observe(sortedNodes: HTMLElement[]): void {
    mutationObserver?.disconnect();
    mutationObserver = null;

    // A single item can't reorder.
    if (typeof MutationObserver !== 'function' || sortedNodes.length < 2) {
      return;
    }

    const observer = new MutationObserver((entries) => {
      // Only verify the order after a move: a node that was removed and later
      // re-added within the same batch. Additions and removals alone can't
      // change the relative order of the remaining items, and items that mount
      // or unmount re-sort through `register`/`unregister`.
      if (!hasMovedNode(entries)) {
        return;
      }

      let previousConnectedNode: Element | null = null;

      // If any connected node now appears before the previous connected node,
      // wrappers/items moved and the index map needs to be rebuilt.
      for (const node of sortedNodes) {
        if (!node.isConnected) {
          continue;
        }

        if (previousConnectedNode && sortByDocumentPosition(previousConnectedNode, node) > 0) {
          observer.disconnect();
          scheduleMapUpdate();
          return;
        }

        previousConnectedNode = node;
      }
    });

    mutationObserver = observer;

    // A reorder that changes item indexes must invert at least one adjacent pair
    // from the previous sorted order. Observing each pair's common parent catches
    // both direct item moves and ancestor wrapper moves at the boundary.
    const roots = new Set<Element>();
    for (let i = 1; i < sortedNodes.length; i += 1) {
      const root = getCommonAncestor(sortedNodes[i - 1], sortedNodes[i]);
      if (root) {
        roots.add(root);
      }
    }

    roots.forEach((root) => observer.observe(root, { childList: true }));
  }

  function flush(): void {
    const [nextItems, automaticNodes] = getCompositeListSnapshot(map);
    const nextMap = syncRefs(nextItems);

    const previousItems = items;
    const changed =
      !previousItems ||
      previousItems.length !== nextItems.length ||
      nextItems.some((item, index) => {
        const previousItem = previousItems[index];
        return (
          item.index !== previousItem.index ||
          item.element !== previousItem.element ||
          item.registration.index !== previousItem.registration.index ||
          item.registration.metadata !== previousItem.registration.metadata
        );
      });

    observe(automaticNodes);
    items = nextItems;
    isDirty = false;

    if (!changed) {
      return;
    }

    listeners.forEach((listener) => listener(nextMap));
    onMapChange?.(nextMap);
  }

  function subscribeMapChange(
    fn: (nextMap: Map<Element, CompositeMetadata<Metadata>>) => void,
  ): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }

  setCompositeListContext<Metadata>({
    register,
    unregister,
    subscribeMapChange,
    nextIndexRef,
  });

  $effect(() => {
    const currentElementsRef = elementsRef;
    const currentLabelsRef = labelsRef;

    untrack(() => {
      if (!isDirty && items) {
        syncRefs(items, currentElementsRef, currentLabelsRef);
      }
    });

    return () => {
      currentElementsRef.current = [];
      if (currentLabelsRef) {
        currentLabelsRef.current = [];
      }
    };
  });

  $effect(() => {
    void mapTick;
    if (isDirty) {
      untrack(() => {
        flush();
      });
    }
  });

  $effect(() => {
    return () => {
      mutationObserver?.disconnect();
      mutationObserver = null;
    };
  });

  function getCompositeListSnapshot<TMetadata>(
    entries: Map<Element, CompositeListRegistration<TMetadata>>,
  ) {
    const reservedIndices = new Set<number>();
    const snapshotItems: CompositeListItem<TMetadata>[] = [];
    const automaticItems: CompositeListItem<TMetadata>[] = [];

    entries.forEach((registration, node) => {
      if (!node.isConnected) {
        return;
      }

      const index = registration.index;
      const item: CompositeListItem<TMetadata> = {
        index: index ?? -1,
        element: node as HTMLElement,
        registration,
      };

      if (index === null) {
        automaticItems.push(item);
      } else if (index >= 0) {
        reservedIndices.add(index);
        snapshotItems.push(item);
      }
    });

    let nextAutomaticIndex = 0;
    automaticItems.sort((a, b) => sortByDocumentPosition(a.element, b.element));

    automaticItems.forEach((item) => {
      while (reservedIndices.has(nextAutomaticIndex)) {
        nextAutomaticIndex += 1;
      }

      item.index = nextAutomaticIndex;
      snapshotItems.push(item);
      nextAutomaticIndex += 1;
    });

    if (reservedIndices.size > 0) {
      snapshotItems.sort((a, b) => a.index - b.index);
    }

    return [snapshotItems, automaticItems.map((item) => item.element)] as const;
  }

  function getCommonAncestor(firstNode: Element, lastNode: Element): Element | null {
    let ancestor = firstNode.parentElement;

    // The `parentElement` walk cannot cross shadow boundaries, so the native
    // `contains` is sufficient here.
    while (ancestor && !ancestor.contains(lastNode)) {
      ancestor = ancestor.parentElement;
    }

    return ancestor;
  }

  function hasMovedNode(entries: MutationRecord[]): boolean {
    for (const entry of entries) {
      for (let i = 0; i < entry.removedNodes.length; i += 1) {
        if (entry.removedNodes[i].isConnected) {
          return true;
        }
      }
    }

    return false;
  }

  function sortByDocumentPosition(a: Element, b: Element): number {
    // Adjacent siblings are the common case for lists that are already in order, and
    // `compareDocumentPosition` scans siblings from the parent's first child, so sorting
    // a long flat list would otherwise be quadratic.
    if (a.nextElementSibling === b) {
      return -1;
    }
    if (b.nextElementSibling === a) {
      return 1;
    }
    // `DOCUMENT_POSITION_CONTAINED_BY` is always reported alongside `FOLLOWING`, and `CONTAINS`
    // alongside `PRECEDING`, so testing `FOLLOWING` alone orders siblings and nested items alike.
    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  }
</script>

{@render children?.()}
