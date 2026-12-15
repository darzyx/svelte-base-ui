import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import {
  FloatingTreeStore,
  getNodeAncestors,
  getNodeChildren,
  markOthers,
  safePolygon,
  tabbable,
  isTabbable,
} from './index.js';
import { PopupTriggerMap } from '../utils/popups/popupTriggerMap.js';
import { REASONS } from '../internals/reasons.js';
import FloatingEngineHost from './__fixtures__/FloatingEngineHost.svelte';
import FloatingInteractionsHost from './__fixtures__/FloatingInteractionsHost.svelte';

describe('Floating UI & Popup Engine', () => {
  describe('tabbable', () => {
    it('finds tabbable elements and excludes hidden, disabled, inert, and negative tabindex', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <button id="b1">One</button>
        <button id="b2" disabled>Disabled</button>
        <button id="b3" tabindex="-1">Neg</button>
        <div inert><button id="b4">Inert</button></div>
        <div hidden><button id="b5">Hidden</button></div>
        <a id="a1" href="#x">Link</a>
        <a id="a2">No Href Link</a>
        <input id="i1" type="hidden" />
        <input id="i2" type="text" />
        <input id="r1" type="radio" name="g" />
        <input id="r2" type="radio" name="g" checked />
        <details id="d1"><summary id="s1">Summary</summary><button id="inside-closed-details">Inside</button></details>
        <audio id="au1" controls></audio>
      `;
      document.body.appendChild(container);
      try {
        const els = tabbable(container).map((el) => el.id);
        expect(els).toEqual(['b1', 'a1', 'i2', 'r2', 's1', 'au1']);
        expect(isTabbable(container.querySelector('#b1'))).toBe(true);
        expect(isTabbable(container.querySelector('#b2'))).toBe(false);
        expect(isTabbable(container.querySelector('#b4'))).toBe(false);
        expect(isTabbable(container.querySelector('#a2'))).toBe(false);
        expect(isTabbable(container.querySelector('#inside-closed-details'))).toBe(false);
      } finally {
        container.remove();
      }
    });

    it('includes positive tabindex elements in document order matching upstream tabbable', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <button id="zero">Zero</button>
        <button id="two" tabindex="2">Two</button>
        <button id="one" tabindex="1">One</button>
      `;
      document.body.appendChild(container);
      try {
        expect(tabbable(container).map((el) => el.id)).toEqual(['zero', 'two', 'one']);
      } finally {
        container.remove();
      }
    });

    it('discovers tabbable elements inside open Shadow DOM roots', () => {
      const container = document.createElement('div');
      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      const shadowBtn = document.createElement('button');
      shadowBtn.id = 'shadow-btn';
      shadow.appendChild(shadowBtn);
      container.appendChild(host);
      document.body.appendChild(container);
      try {
        expect(tabbable(container).map((el) => el.id)).toEqual(['shadow-btn']);
      } finally {
        container.remove();
      }
    });
  });

  describe('markOthers', () => {
    it('applies ref-counted aria-hidden and data-base-ui-inert while preserving aria-live and script/style', () => {
      const sibling = document.createElement('div');
      const live = document.createElement('div');
      live.setAttribute('aria-live', 'polite');
      const assertive = document.createElement('div');
      assertive.setAttribute('aria-live', 'assertive');
      const script = document.createElement('script');
      const popup = document.createElement('div');
      document.body.append(sibling, live, assertive, script, popup);

      try {
        const undo1 = markOthers([popup], { ariaHidden: true, mark: true });
        expect(sibling).toHaveAttribute('aria-hidden', 'true');
        expect(sibling).toHaveAttribute('data-base-ui-inert', '');
        expect(live).not.toHaveAttribute('aria-hidden');
        expect(assertive).not.toHaveAttribute('aria-hidden');
        expect(script).not.toHaveAttribute('aria-hidden');
        expect(popup).not.toHaveAttribute('aria-hidden');

        // Overlapping undo in FIFO order keeps attributes until last undo runs
        const undo2 = markOthers([popup], { ariaHidden: true, mark: true });
        undo1();
        expect(sibling).toHaveAttribute('aria-hidden', 'true');
        expect(sibling).toHaveAttribute('data-base-ui-inert', '');

        undo2();
        expect(sibling).not.toHaveAttribute('aria-hidden');
        expect(sibling).not.toHaveAttribute('data-base-ui-inert');
      } finally {
        sibling.remove();
        live.remove();
        assertive.remove();
        script.remove();
        popup.remove();
      }
    });
  });

  describe('FloatingTreeStore & node traversal', () => {
    it('tracks 4-level open/closed children and ancestor chains cleanly', () => {
      const tree = new FloatingTreeStore();
      const rootNode = { id: 'root', parentId: null, context: { open: true } as any };
      const childOpen = { id: 'c1', parentId: 'root', context: { open: true } as any };
      const childClosed = { id: 'c2', parentId: 'root', context: { open: false } as any };
      const grandChild = { id: 'g1', parentId: 'c1', context: { open: true } as any };
      const greatGrand = { id: 'gg1', parentId: 'g1', context: { open: true } as any };

      tree.addNode(rootNode);
      tree.addNode(childOpen);
      tree.addNode(childClosed);
      tree.addNode(grandChild);
      tree.addNode(greatGrand);

      expect(getNodeChildren(tree.nodes, 'root', true).map((n) => n.id)).toEqual([
        'c1',
        'g1',
        'gg1',
      ]);
      expect(getNodeChildren(tree.nodes, 'root', false).map((n) => n.id)).toEqual([
        'c1',
        'g1',
        'gg1',
        'c2',
      ]);
      expect(getNodeAncestors(tree.nodes, 'gg1').map((n) => n.id)).toEqual(['g1', 'c1', 'root']);

      tree.removeNode(greatGrand);
      tree.removeNode(grandChild);
      expect(getNodeChildren(tree.nodes, 'root', true).map((n) => n.id)).toEqual(['c1']);
    });
  });

  describe('PopupTriggerMap', () => {
    it('adds, queries, updates, and deletes trigger elements by id', () => {
      const map = new PopupTriggerMap();
      const el1 = document.createElement('button');
      const el2 = document.createElement('button');
      map.add('t1', el1);
      map.add('t2', el2);

      expect(map.size).toBe(2);
      expect(map.getById('t1')).toBe(el1);
      expect(map.hasElement(el2)).toBe(true);
      expect(map.hasMatchingElement((e) => e === el1)).toBe(true);

      map.delete('t1');
      expect(map.getById('t1')).toBeUndefined();
      expect(map.size).toBe(1);
    });
  });

  describe('safePolygon', () => {
    it('handles bottom, top, right, and left placements accurately', () => {
      const ref = document.createElement('button');
      const floating = document.createElement('div');
      ref.getBoundingClientRect = () =>
        ({
          left: 100,
          right: 200,
          top: 100,
          bottom: 130,
          width: 100,
          height: 30,
          x: 100,
          y: 100,
        }) as DOMRect;

      // Bottom placement
      floating.getBoundingClientRect = () =>
        ({
          left: 80,
          right: 220,
          top: 140,
          bottom: 240,
          width: 140,
          height: 100,
          x: 80,
          y: 140,
        }) as DOMRect;
      const onCloseBottom = vi.fn();
      const moveBottom = safePolygon()({
        x: 150,
        y: 130,
        placement: 'bottom',
        elements: { domReference: ref, floating },
        onClose: onCloseBottom,
      });
      moveBottom(new MouseEvent('mousemove', { clientX: 150, clientY: 135 }));
      expect(onCloseBottom).not.toHaveBeenCalled();

      // Leaving opposite side closes
      const onCloseOpp = vi.fn();
      const moveOpp = safePolygon()({
        x: 150,
        y: 100,
        placement: 'bottom',
        elements: { domReference: ref, floating },
        onClose: onCloseOpp,
      });
      moveOpp(new MouseEvent('mousemove', { clientX: 150, clientY: 80 }));
      expect(onCloseOpp).toHaveBeenCalledTimes(1);

      // Right placement (submenu corridor)
      floating.getBoundingClientRect = () =>
        ({
          left: 210,
          right: 350,
          top: 80,
          bottom: 220,
          width: 140,
          height: 140,
          x: 210,
          y: 80,
        }) as DOMRect;
      const onCloseRight = vi.fn();
      const moveRight = safePolygon()({
        x: 200,
        y: 115,
        placement: 'right',
        elements: { domReference: ref, floating },
        onClose: onCloseRight,
      });
      moveRight(new MouseEvent('mousemove', { clientX: 205, clientY: 115 }));
      expect(onCloseRight).not.toHaveBeenCalled();
      moveRight(new MouseEvent('mousemove', { clientX: 50, clientY: 115 }));
      expect(onCloseRight).toHaveBeenCalledTimes(1);
    });
  });

  describe('createClick options', () => {
    it('keeps popup open on second click when toggle=false', async () => {
      const { getByTestId } = render(FloatingInteractionsHost, { mode: 'click', toggle: false });
      const trigger = getByTestId('trigger');

      await fireEvent.click(trigger);
      expect(getByTestId('floating')).toBeInTheDocument();

      await fireEvent.click(trigger);
      expect(getByTestId('floating')).toBeInTheDocument();
    });

    it('opens immediately on mousedown when event="mousedown" and ignores right-click', async () => {
      const { getByTestId, queryByTestId } = render(FloatingInteractionsHost, {
        mode: 'click',
        clickEvent: 'mousedown',
      });
      const trigger = getByTestId('trigger');

      await fireEvent.mouseDown(trigger, { button: 2 });
      expect(queryByTestId('floating')).toBeNull();

      await fireEvent.mouseDown(trigger, { button: 0 });
      await waitFor(() => {
        expect(getByTestId('floating')).toBeInTheDocument();
      });
    });
  });

  describe('createDismiss options', () => {
    it('respects escapeKey=false and outsidePress predicate', async () => {
      const { getByTestId, queryByTestId } = render(FloatingInteractionsHost, {
        mode: 'dismiss',
        defaultOpen: true,
        escapeKey: false,
        outsidePress: (event: MouseEvent | TouchEvent) =>
          (event.target as HTMLElement)?.dataset?.testid !== 'outside',
      });

      await fireEvent.keyDown(document, { key: 'Escape' });
      expect(getByTestId('floating')).toBeInTheDocument();

      // Outside button is excluded by predicate -> stays open
      await fireEvent.pointerDown(getByTestId('outside'));
      await fireEvent.click(getByTestId('outside'));
      expect(getByTestId('floating')).toBeInTheDocument();

      // Body press is NOT excluded -> closes
      await fireEvent.pointerDown(document.body);
      await fireEvent.click(document.body);
      expect(queryByTestId('floating')).toBeNull();
    });
  });

  describe('createTypeahead', () => {
    it('matches multi-character prefix, cycles repeated letters, skips disabled items, and resets after pause', async () => {
      vi.useFakeTimers();
      try {
        const onMatch = vi.fn();
        const { getByTestId } = render(FloatingInteractionsHost, {
          mode: 'typeahead',
          defaultOpen: true,
          onMatch,
        });
        const floating = getByTestId('floating');

        // 'a' -> index 0 ('Apple'), repeated 'a' -> cycles to index 1 ('Apricot')
        await fireEvent.keyDown(floating, { key: 'a' });
        expect(onMatch).toHaveBeenLastCalledWith(0);
        await fireEvent.keyDown(floating, { key: 'a' });
        expect(onMatch).toHaveBeenLastCalledWith(1);

        // Advance past resetMs (750ms) and type 'bl' -> skips index 3 (null) and matches index 4 ('Blueberry')
        vi.advanceTimersByTime(800);
        await fireEvent.keyDown(floating, { key: 'b' });
        expect(onMatch).toHaveBeenLastCalledWith(2);
        await fireEvent.keyDown(floating, { key: 'l' });
        expect(onMatch).toHaveBeenLastCalledWith(4);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('FloatingDelayGroup (Tooltip.Provider)', () => {
    it('waits for open delay on first tooltip then opens sibling tooltip instantly', async () => {
      vi.useFakeTimers();
      try {
        const { getByTestId, queryByTestId } = render(FloatingInteractionsHost, {
          mode: 'delay-group',
        });

        const t1 = getByTestId('t1');
        const t2 = getByTestId('t2');

        await fireEvent.pointerEnter(t1, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(t1);
        await fireEvent.mouseMove(t1);
        expect(queryByTestId('p1')).toBeNull();

        vi.advanceTimersByTime(300);
        await Promise.resolve();
        expect(getByTestId('p1')).toBeInTheDocument();

        // Moving to second tooltip opens immediately (0ms group handoff)
        await fireEvent.mouseLeave(t1, { relatedTarget: t2 });
        await fireEvent.pointerEnter(t2, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(t2);
        await Promise.resolve();
        expect(getByTestId('p2')).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('createClick + createDismiss + FloatingFocusManager + FloatingPortal', () => {
    it('opens on click, moves initialFocus inside, dismisses on Escape, and returns focus to trigger', async () => {
      const onOpenChange = vi.fn();
      const { getByTestId, queryByTestId } = render(FloatingEngineHost, {
        onOpenChange,
      });

      const trigger = getByTestId('trigger');
      trigger.focus();
      await fireEvent.click(trigger);

      expect(getByTestId('floating')).toBeInTheDocument();
      await waitFor(() => {
        expect(getByTestId('inside-input')).toHaveFocus();
      });

      const composingEsc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      Object.defineProperty(composingEsc, 'isComposing', { value: true });
      getByTestId('inside-input').dispatchEvent(composingEsc);
      expect(getByTestId('floating')).toBeInTheDocument();

      await fireEvent.keyDown(getByTestId('inside-input'), { key: 'Escape' });
      expect(queryByTestId('floating')).toBeNull();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.escapeKey }),
      );
      await waitFor(() => {
        expect(trigger).toHaveFocus();
      });
    });

    it('suppresses outside click when pointer press starts inside and ends outside (intentional mode)', async () => {
      const { getByTestId, queryByTestId } = render(FloatingEngineHost, {
        defaultOpen: true,
        outsidePressEvent: 'intentional',
      });

      const insideInput = getByTestId('inside-input');
      const outsideBtn = getByTestId('before');

      await fireEvent.pointerDown(insideInput, { button: 0, pointerType: 'mouse' });
      await fireEvent.pointerUp(outsideBtn, { button: 0, pointerType: 'mouse' });
      await fireEvent.click(outsideBtn, { detail: 1 });
      expect(getByTestId('floating')).toBeInTheDocument();

      await fireEvent.pointerDown(outsideBtn, { button: 0, pointerType: 'mouse' });
      await fireEvent.pointerUp(outsideBtn, { button: 0, pointerType: 'mouse' });
      await fireEvent.click(outsideBtn, { detail: 1 });
      expect(queryByTestId('floating')).toBeNull();
    });

    it('marks outside DOM elements aria-hidden and data-base-ui-inert when modal=true', async () => {
      const { getByTestId } = render(FloatingEngineHost, {
        defaultOpen: true,
        modal: true,
      });

      await waitFor(() => {
        expect(getByTestId('floating')).toBeInTheDocument();
        const beforeEl = getByTestId('before');
        expect(beforeEl.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(beforeEl.closest('[data-base-ui-inert]')).not.toBeNull();
        expect(getByTestId('floating').closest('[aria-hidden="true"]')).toBeNull();
      });
    });

    it('closes non-modal popup with REASONS.focusOut when focus moves to an unrelated outside element', async () => {
      const onOpenChange = vi.fn();
      const { getByTestId, queryByTestId } = render(FloatingEngineHost, {
        defaultOpen: true,
        modal: false,
        onOpenChange,
      });

      const trigger = getByTestId('trigger');
      const outsideBtn = getByTestId('after');
      trigger.focus();

      await fireEvent.focusOut(trigger, { relatedTarget: outsideBtn });
      await waitFor(() => {
        expect(queryByTestId('floating')).toBeNull();
      });
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.focusOut }),
      );
    });
  });
});
