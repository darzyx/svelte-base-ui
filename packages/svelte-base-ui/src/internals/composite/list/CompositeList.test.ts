import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { renderAndHydrate } from '../../../test/hydrate.js';
import type { CompositeListRefObject } from './index.js';
import BasicListHost from './__fixtures__/BasicListHost.svelte';
import GuessBaselineHost from './__fixtures__/GuessBaselineHost.svelte';
import HydrationListHost from './__fixtures__/HydrationListHost.svelte';
import KeyedGroupsHost from './__fixtures__/KeyedGroupsHost.svelte';
import LabelledListHost from './__fixtures__/LabelledListHost.svelte';
import ListItem from './__fixtures__/ListItem.svelte';
import MetadataListHost from './__fixtures__/MetadataListHost.svelte';
import NestedSectionHost from './__fixtures__/NestedSectionHost.svelte';
import ReplaceAndHideHost from './__fixtures__/ReplaceAndHideHost.svelte';
import ReplacementRefsHost from './__fixtures__/ReplacementRefsHost.svelte';
import ShadowBoundaryHost from './__fixtures__/ShadowBoundaryHost.svelte';
import SwitchingTargetHost from './__fixtures__/SwitchingTargetHost.svelte';
import VanishingItemHost from './__fixtures__/VanishingItemHost.svelte';

describe('<CompositeList />', () => {
  afterEach(() => {
    cleanup();
  });

  describe('prop: elementsRef', () => {
    it('cleans up refs on unmount', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };

      const { unmount } = render(BasicListHost, {
        props: {
          elementsRef,
          labelsRef,
          items: [{ key: '0' }, { key: '1' }, { key: '2' }],
        },
      });

      expect(elementsRef.current).toHaveLength(3);
      expect(labelsRef.current).toHaveLength(3);

      unmount();
      expect(elementsRef.current).toHaveLength(0);
      expect(labelsRef.current).toHaveLength(0);
    });

    it('keeps refs populated for items whose guessed index is already correct', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          labelsRef,
          items: [
            { key: 'a', label: 'a', guess: true, passLabel: true },
            { key: 'b', label: 'b', guess: true, passLabel: true },
            { key: 'c', label: 'c', guess: true, passLabel: true },
          ],
        },
      });

      await waitFor(() => {
        expect(elementsRef.current[0]).toBe(screen.getByTestId('a'));
      });
      expect(elementsRef.current[1]).toBe(screen.getByTestId('b'));
      expect(elementsRef.current[2]).toBe(screen.getByTestId('c'));
      expect(labelsRef.current).toEqual(['a', 'b', 'c']);
    });

    it('only publishes maps that are aligned with the element registry', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const snapshots: Array<{
        elements: Array<HTMLElement | null>;
        mapElements: Element[];
      }> = [];

      const onMapChange = (map: Map<Element, unknown>) => {
        snapshots.push({
          elements: [...elementsRef.current],
          mapElements: Array.from(map.keys()),
        });
      };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          onMapChange,
          items: ['a', 'b', 'c'].map((label) => ({ key: label, label })),
        },
      });

      expect(snapshots).toHaveLength(1);

      await rerender({
        elementsRef,
        onMapChange,
        items: ['a', 'b', 'c', 'd'].map((label) => ({ key: label, label })),
      });

      expect(snapshots).toHaveLength(2);
      snapshots.forEach((snapshot) => {
        expect(snapshot.elements).toEqual(snapshot.mapElements);
      });
    });

    it('registers explicitly indexed items in their index-addressed slots', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onMapChange = vi.fn();

      render(BasicListHost, {
        props: {
          elementsRef,
          onMapChange,
          items: [
            { key: 'two', label: 'two', index: 2 },
            { key: 'zero', label: 'zero', index: 0 },
            { key: 'one', label: 'one', index: 1 },
          ],
        },
      });

      const map = onMapChange.mock.lastCall?.[0] as Map<Element, { index: number }>;
      expect(Array.from(map.values(), (metadata) => metadata.index)).toEqual([0, 1, 2]);
      expect(elementsRef.current).toEqual([
        screen.getByTestId('zero'),
        screen.getByTestId('one'),
        screen.getByTestId('two'),
      ]);
    });

    it('reserves explicit slots when assigning automatic indexes', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          items: [
            { key: 'auto-1', label: 'automatic one' },
            { key: 'explicit-0', label: 'explicit zero', index: 0 },
            { key: 'auto-2', label: 'automatic two' },
          ],
        },
      });

      expect(elementsRef.current).toEqual([
        screen.getByTestId('explicit zero'),
        screen.getByTestId('automatic one'),
        screen.getByTestId('automatic two'),
      ]);
      expect(screen.getByTestId('automatic one')).toHaveAttribute('data-index', '1');
      expect(screen.getByTestId('automatic two')).toHaveAttribute('data-index', '2');
    });

    it('does not consume an index guess for an explicitly indexed item', () => {
      const baselineElementsRef: CompositeListRefObject<Array<HTMLElement | null>> = {
        current: [],
      };
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(GuessBaselineHost, {
        props: {
          baselineElementsRef,
          elementsRef,
        },
      });

      expect(screen.getByTestId('automatic').dataset.initialIndex).toBe(
        screen.getByTestId('baseline automatic').dataset.initialIndex,
      );
      expect(elementsRef.current[0]).toBe(screen.getByTestId('automatic'));
      expect(elementsRef.current[1]).toBe(screen.getByTestId('explicit'));
    });

    it('syncs replacement refs without publishing an unchanged map', async () => {
      const user = userEvent.setup();
      const firstElementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const secondElementsRef: CompositeListRefObject<Array<HTMLElement | null>> = {
        current: [null, null],
      };
      const firstLabelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };
      const secondLabelsRef: CompositeListRefObject<Array<string | null>> = {
        current: [null, null],
      };
      const onMapChange = vi.fn();

      render(ReplacementRefsHost, {
        props: {
          firstElementsRef,
          secondElementsRef,
          firstLabelsRef,
          secondLabelsRef,
          onMapChange,
        },
      });

      const item = screen.getByTestId('item');
      expect(firstElementsRef.current).toEqual([item]);
      expect(firstLabelsRef.current).toEqual(['item']);
      onMapChange.mockClear();

      await user.click(screen.getByRole('button', { name: 'Replace ref' }));

      expect(firstElementsRef.current).toEqual([]);
      expect(firstLabelsRef.current).toEqual([]);
      expect(secondElementsRef.current).toEqual([item]);
      expect(secondLabelsRef.current).toEqual(['item']);
      expect(onMapChange).not.toHaveBeenCalled();
    });

    it('registers a replacement render target', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(SwitchingTargetHost, {
        props: { elementsRef },
      });

      const initialItem = screen.getByTestId('item');

      await user.click(screen.getByRole('button', { name: 'Replace target' }));

      const replacementItem = screen.getByTestId('item');
      expect(replacementItem).not.toBe(initialItem);
      expect(initialItem.isConnected).toBe(false);
      expect(elementsRef.current).toEqual([replacementItem]);
    });

    it('does not register negative explicit indexes', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          items: [{ key: 'item', label: 'item', index: -1 }],
        },
      });

      expect(elementsRef.current).toHaveLength(0);
      expect(Object.hasOwn(elementsRef.current, '-1')).toBe(false);
    });

    it('updates refs when an item mounts from a nested state update', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(NestedSectionHost, {
        props: {
          elementsRef,
          initialShown: false,
          buttonLabel: 'Add item',
        },
      });

      await user.click(screen.getByRole('button', { name: 'Add item' }));

      expect(elementsRef.current).toEqual([
        screen.getByTestId('first'),
        screen.getByTestId('nested'),
        screen.getByTestId('last'),
      ]);
    });

    it('updates refs when an item unmounts from a nested state update', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onMapChange = vi.fn();

      render(NestedSectionHost, {
        props: {
          elementsRef,
          onMapChange,
          initialShown: true,
          buttonLabel: 'Remove item',
        },
      });

      expect(elementsRef.current).toHaveLength(3);

      await user.click(screen.getByRole('button', { name: 'Remove item' }));

      expect(elementsRef.current).toEqual([
        screen.getByTestId('first'),
        screen.getByTestId('last'),
      ]);
      const map = onMapChange.mock.lastCall?.[0] as Map<Element, unknown>;
      expect(Array.from(map.keys())).toEqual([
        screen.getByTestId('first'),
        screen.getByTestId('last'),
      ]);
      expect(screen.getByTestId('last')).toHaveAttribute('data-index', '1');
    });

    it('keeps syncing refs after replacing items', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      let hideItem: () => void = () => {};

      render(ReplaceAndHideHost, {
        props: {
          elementsRef,
          onRegisterHide: (fn: () => void) => {
            hideItem = fn;
          },
        },
      });

      await user.click(screen.getByRole('button', { name: 'Replace' }));

      expect(elementsRef.current).toEqual([screen.getByTestId('c'), screen.getByTestId('d')]);

      // The item hides itself without re-rendering the parent list.
      flushSync(() => {
        hideItem();
      });

      expect(elementsRef.current).toEqual([screen.getByTestId('c')]);
    });

    it('assigns correct guessed indexes during the first render', () => {
      const effectCounts: Record<string, number> = { a: 0, b: 0, c: 0 };
      const initialIndexes: Record<string, number> = {};
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          items: (['a', 'b', 'c'] as const).map((label) => ({
            key: label,
            label,
            guess: true,
            onInitialIndex: (initialIndex: number) => {
              initialIndexes[label] = initialIndex;
            },
            onIndexEffect: () => {
              effectCounts[label] += 1;
            },
          })),
        },
      });

      expect(initialIndexes).toEqual({ a: 0, b: 1, c: 2 });
      expect(effectCounts).toEqual({ a: 1, b: 1, c: 1 });
      expect(elementsRef.current).toEqual([
        screen.getByTestId('a'),
        screen.getByTestId('b'),
        screen.getByTestId('c'),
      ]);
    });

    it('re-registers an item when its explicit index changes or is removed', async () => {
      const attachCalls: Array<HTMLElement | null> = [];
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onAttachCall = (node: HTMLElement | null) => {
        attachCalls.push(node);
      };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          items: [{ key: 'tracked', label: 'tracked', guess: true, index: 0, onAttachCall }],
        },
      });

      const tracked = screen.getByTestId('tracked');
      expect(attachCalls).toEqual([tracked]);
      expect(elementsRef.current[0]).toBe(tracked);

      await rerender({
        elementsRef,
        items: [{ key: 'tracked', label: 'tracked', guess: true, index: 2, onAttachCall }],
      });

      expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '2');
      expect(Object.hasOwn(elementsRef.current, 0)).toBe(false);
      expect(elementsRef.current[2]).toBe(tracked);

      await rerender({
        elementsRef,
        items: [{ key: 'tracked', label: 'tracked', guess: true, index: undefined, onAttachCall }],
      });

      await waitFor(() => {
        expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '0');
      });
      expect(elementsRef.current).toEqual([tracked]);
      // Stable Svelte 5 attachment identity: updating registration params re-registers via
      // nested $effect without tearing down the element attachment itself.
      expect(attachCalls).toEqual([tracked]);
    });

    it('resolves an automatic index when the equivalent explicit index is removed', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          items: [{ key: 'indexed', label: 'indexed', index: 0 }],
        },
      });

      await rerender({
        elementsRef,
        items: [{ key: 'indexed', label: 'indexed', index: undefined }],
      });

      await waitFor(() => {
        expect(screen.getByTestId('indexed')).toHaveAttribute('data-index', '0');
      });
    });

    it('does not detach item refs when an index shifts', async () => {
      const attachCalls: Array<HTMLElement | null> = [];
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onAttachCall = (node: HTMLElement | null) => {
        attachCalls.push(node);
      };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          items: [{ key: 'tracked', label: 'tracked', onAttachCall }],
        },
      });

      const tracked = screen.getByTestId('tracked');
      expect(attachCalls).toEqual([tracked]);

      await rerender({
        elementsRef,
        items: [
          { key: 'before', label: 'before' },
          { key: 'tracked', label: 'tracked', onAttachCall },
        ],
      });

      await waitFor(() => {
        expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '1');
      });
      expect(attachCalls).toEqual([tracked]);
    });

    it('excludes items detached outside Svelte from the registry', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onMapChange = vi.fn();

      const items = ['a', 'b', 'c'].map((label) => ({ key: label, label }));
      const extraItem = { key: 'd', label: 'd' };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          onMapChange,
          items,
          containerTestId: 'group',
          extraItem,
          showExtra: false,
        },
      });

      // Detaching a registered item outside Svelte never runs its attachment cleanup, so it
      // stays registered while disconnected. `compareDocumentPosition` is meaningless
      // for it, and leaving it in would scramble the order of every other item.
      const detached = screen.getByTestId('b');
      detached.remove();

      await rerender({
        elementsRef,
        onMapChange,
        items,
        containerTestId: 'group',
        extraItem,
        showExtra: true,
      });

      expect(elementsRef.current).toEqual([
        screen.getByTestId('a'),
        screen.getByTestId('c'),
        screen.getByTestId('d'),
      ]);
      const map = onMapChange.mock.lastCall?.[0] as Map<Element, unknown>;
      expect(Array.from(map.keys())).toEqual([
        screen.getByTestId('a'),
        screen.getByTestId('c'),
        screen.getByTestId('d'),
      ]);
    });

    it('skips detached items while verifying order after a move', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          containerTestId: 'list',
          items: ['a', 'b', 'c'].map((label) => ({ key: label, label })),
        },
      });

      const list = screen.getByTestId('list');
      const a = screen.getByTestId('a');
      const c = screen.getByTestId('c');

      // One batch that both detaches a registered item and moves another. The move makes the
      // observer verify order, and the verification walks the detached item, which no longer
      // has a meaningful document position.
      screen.getByTestId('b').remove();
      list.insertBefore(c, a);

      await waitFor(() => {
        expect(screen.getByTestId('c')).toHaveAttribute('data-index', '0');
      });
      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
    });

    it('updates the registry when a mounted item stops rendering an element', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(VanishingItemHost, {
        props: { elementsRef },
      });

      expect(elementsRef.current).toEqual([screen.getByTestId('tail')]);

      await user.click(screen.getByRole('button', { name: 'Toggle element' }));
      expect(elementsRef.current).toHaveLength(2);

      // The item stays mounted and subscribed while its element detaches, so the next
      // publication reaches a subscriber whose node is gone.
      await user.click(screen.getByRole('button', { name: 'Toggle element' }));

      expect(elementsRef.current).toEqual([screen.getByTestId('tail')]);
      expect(screen.getByTestId('tail')).toHaveAttribute('data-index', '0');
    });

    it('updates indexes when a leaf item moves outside Svelte', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      render(BasicListHost, {
        props: {
          elementsRef,
          containerTestId: 'container',
          items: ['a', 'b', 'c'].map((label) => ({ key: label, label })),
        },
      });

      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');

      const container = screen.getByTestId('container');
      container.appendChild(screen.getByTestId('a'));

      await waitFor(() => {
        expect(screen.getByTestId('a')).toHaveAttribute('data-index', '2');
      });
      expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
      expect(screen.getByTestId('c')).toHaveAttribute('data-index', '1');
      expect(elementsRef.current).toEqual([
        screen.getByTestId('b'),
        screen.getByTestId('c'),
        screen.getByTestId('a'),
      ]);
    });

    it('observes each shared mutation root once', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      try {
        render(BasicListHost, {
          props: {
            elementsRef,
            containerTestId: 'list',
            items: ['a', 'b', 'c'].map((label) => ({ key: label, label })),
          },
        });

        const observedRoots = observe.mock.calls.map(([root]) => root);
        expect(observedRoots).toEqual([screen.getByTestId('list')]);
      } finally {
        observe.mockRestore();
      }
    });

    it('updates indexes when keyed groups reorder', async () => {
      const user = userEvent.setup();

      render(KeyedGroupsHost);

      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');
      expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');

      await user.click(screen.getByRole('button', { name: 'Reorder' }));

      await waitFor(() => {
        expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
      });
      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
    });

    it('observes reorders after the list grows from one item', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      const { rerender } = render(BasicListHost, {
        props: {
          elementsRef,
          items: [{ key: 'a', label: 'a' }],
        },
      });

      await rerender({
        elementsRef,
        items: [
          { key: 'a', label: 'a' },
          { key: 'b', label: 'b' },
        ],
      });

      await rerender({
        elementsRef,
        items: [
          { key: 'b', label: 'b' },
          { key: 'a', label: 'a' },
        ],
      });

      await waitFor(() => {
        expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
      });
      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
    });

    it('updates indexes when grouped items reorder alongside unrelated mutations', async () => {
      render(KeyedGroupsHost, {
        props: { showReorderButton: false },
      });

      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');
      expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');

      const list = screen.getByTestId('list');
      const groupA = screen.getByTestId('group-a');
      const groupB = screen.getByTestId('group-b');
      const badge = list.ownerDocument.createElement('span');
      badge.setAttribute('data-testid', 'badge');

      list.insertBefore(groupB, groupA);
      list.appendChild(badge);

      await waitFor(() => {
        expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
      });
      expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
      expect(screen.getByTestId('badge')).toBeInTheDocument();
    });

    it('ignores mutations for unrelated leaf nodes', async () => {
      const user = userEvent.setup();
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };
      const onMapChange = vi.fn();

      render(BasicListHost, {
        props: {
          elementsRef,
          labelsRef,
          onMapChange,
          containerTestId: 'list',
          withRemovableBadge: true,
          items: [
            { key: 'a', label: 'a' },
            { key: 'b', label: 'b' },
          ],
        },
      });

      await waitFor(() => {
        expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');
      });
      onMapChange.mockClear();

      await user.click(screen.getByRole('button', { name: 'Remove badge' }));

      await waitFor(() => {
        expect(screen.queryByTestId('badge')).toBe(null);
      });
      expect(onMapChange).not.toHaveBeenCalled();
    });

    it('registers items that sit across a shadow boundary', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowContainer = document.createElement('div');
      host.attachShadow({ mode: 'open' }).appendChild(shadowContainer);

      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      try {
        // No ancestor can `contain` both items, so the pair has no common root to observe.
        // Registration still has to hold.
        const { unmount } = render(ShadowBoundaryHost, {
          props: {
            elementsRef,
            shadowContainer,
          },
        });

        await waitFor(() => {
          expect(shadowContainer.querySelector('[data-testid="shadow"]')).not.toBe(null);
        });

        const shadowItem = shadowContainer.querySelector('[data-testid="shadow"]');
        expect(shadowItem).not.toBe(null);
        expect(elementsRef.current).toHaveLength(2);
        expect(elementsRef.current).toContain(screen.getByTestId('light'));
        expect(elementsRef.current).toContain(shadowItem);

        unmount();
        expect(elementsRef.current).toHaveLength(0);
      } finally {
        host.remove();
      }
    });
  });

  describe('prop: labelsRef', () => {
    it('resolves each label source', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };

      render(LabelledListHost, {
        props: {
          elementsRef,
          labelsRef,
          items: [
            { key: 'explicit', testId: 'explicit', label: 'explicit label', text: 'ignored' },
            // An explicit `null` means "no label", and must not fall back to the text.
            { key: 'null-label', testId: 'null-label', label: null, text: 'not a label' },
            { key: 'text-ref', testId: 'text-ref', useTextRef: true, text: 'from text ref' },
            { key: 'element-text', testId: 'element-text', text: 'from element' },
          ],
        },
      });

      expect(labelsRef.current).toEqual(['explicit label', null, 'from text ref', 'from element']);
    });

    it('drops label slots for items that unmount', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };

      const { rerender } = render(LabelledListHost, {
        props: {
          elementsRef,
          labelsRef,
          items: ['a', 'b', 'c'].map((item) => ({ key: item, testId: item, label: item })),
        },
      });

      expect(labelsRef.current).toEqual(['a', 'b', 'c']);

      await rerender({
        elementsRef,
        labelsRef,
        items: [{ key: 'a', testId: 'a', label: 'a' }],
      });

      expect(labelsRef.current).toEqual(['a']);
    });

    it('updates the label of a mounted item', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const labelsRef: CompositeListRefObject<Array<string | null>> = { current: [] };

      const { rerender } = render(LabelledListHost, {
        props: {
          elementsRef,
          labelsRef,
          items: [{ key: 'item', testId: 'item', label: 'before' }],
        },
      });

      expect(labelsRef.current).toEqual(['before']);

      await rerender({
        elementsRef,
        labelsRef,
        items: [{ key: 'item', testId: 'item', label: 'after' }],
      });

      expect(labelsRef.current).toEqual(['after']);
    });
  });

  describe('prop: onMapChange', () => {
    it('publishes item metadata alongside the index', () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };
      const onMapChange = vi.fn();

      render(MetadataListHost, {
        props: {
          elementsRef,
          onMapChange,
        },
      });

      const map = onMapChange.mock.lastCall?.[0] as Map<Element, { kind: string; index: number }>;
      expect(map.get(screen.getByTestId('first'))).toEqual({ kind: 'alpha', index: 0 });
      expect(map.get(screen.getByTestId('second'))).toEqual({ kind: 'beta', index: 1 });
    });
  });

  describe('server-side rendering', () => {
    it('hydrates a server-rendered list without a mismatch', async () => {
      const elementsRef: CompositeListRefObject<Array<HTMLElement | null>> = { current: [] };

      const result = await renderAndHydrate({
        component: HydrationListHost,
        props: { elementsRef },
      });

      try {
        // SSR renders items with index -1 before client attachments register them.
        expect(result.ssrHtml).toContain('data-testid="a"');
        expect(result.ssrHtml).toContain('data-testid="b"');
        expect(result.ssrHtml).toContain('data-index="-1"');

        await waitFor(() => {
          expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');
        });
        expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');
        expect(elementsRef.current).toEqual([screen.getByTestId('a'), screen.getByTestId('b')]);
      } finally {
        result.cleanup();
      }
    });
  });

  describe('without a parent list', () => {
    it('renders an item that is not wrapped in a list', () => {
      const { unmount } = render(ListItem, {
        props: { label: 'orphan' },
      });

      // The default context no-ops keep a stray item inert rather than throwing.
      expect(screen.getByTestId('orphan')).toBeInTheDocument();
      expect(screen.getByTestId('orphan')).toHaveAttribute('data-index', '-1');
      expect(() => unmount()).not.toThrow();
    });
  });
});
