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
        <input id="i1" type="hidden" />
        <input id="i2" type="text" />
        <input id="r1" type="radio" name="g" />
        <input id="r2" type="radio" name="g" checked />
      `;
      document.body.appendChild(container);
      try {
        const els = tabbable(container).map((el) => el.id);
        expect(els).toEqual(['b1', 'a1', 'i2', 'r2']);
        expect(isTabbable(container.querySelector('#b1'))).toBe(true);
        expect(isTabbable(container.querySelector('#b2'))).toBe(false);
        expect(isTabbable(container.querySelector('#b4'))).toBe(false);
      } finally {
        container.remove();
      }
    });
  });

  describe('markOthers', () => {
    it('applies ref-counted aria-hidden and data-base-ui-inert while preserving aria-live', () => {
      const sibling = document.createElement('div');
      const live = document.createElement('div');
      live.setAttribute('aria-live', 'polite');
      const popup = document.createElement('div');
      document.body.append(sibling, live, popup);

      try {
        const undo1 = markOthers([popup], { ariaHidden: true, mark: true });
        expect(sibling).toHaveAttribute('aria-hidden', 'true');
        expect(sibling).toHaveAttribute('data-base-ui-inert', '');
        expect(live).not.toHaveAttribute('aria-hidden');
        expect(popup).not.toHaveAttribute('aria-hidden');

        const undo2 = markOthers([popup], { ariaHidden: true, mark: true });
        undo1();
        // Still locked by undo2
        expect(sibling).toHaveAttribute('aria-hidden', 'true');
        expect(sibling).toHaveAttribute('data-base-ui-inert', '');

        undo2();
        expect(sibling).not.toHaveAttribute('aria-hidden');
        expect(sibling).not.toHaveAttribute('data-base-ui-inert');
      } finally {
        sibling.remove();
        live.remove();
        popup.remove();
      }
    });
  });

  describe('FloatingTreeStore & node traversal', () => {
    it('tracks open children and ancestors cleanly', () => {
      const tree = new FloatingTreeStore();
      const rootNode = { id: 'root', parentId: null, context: { open: true } as any };
      const childOpen = { id: 'c1', parentId: 'root', context: { open: true } as any };
      const childClosed = { id: 'c2', parentId: 'root', context: { open: false } as any };
      const grandChild = { id: 'g1', parentId: 'c1', context: { open: true } as any };

      tree.addNode(rootNode);
      tree.addNode(childOpen);
      tree.addNode(childClosed);
      tree.addNode(grandChild);

      expect(getNodeChildren(tree.nodes, 'root', true).map((n) => n.id)).toEqual(['c1', 'g1']);
      expect(getNodeChildren(tree.nodes, 'root', false).map((n) => n.id)).toEqual([
        'c1',
        'g1',
        'c2',
      ]);
      expect(getNodeAncestors(tree.nodes, 'g1').map((n) => n.id)).toEqual(['c1', 'root']);

      tree.removeNode(grandChild);
      expect(getNodeChildren(tree.nodes, 'root', true).map((n) => n.id)).toEqual(['c1']);
    });
  });

  describe('PopupTriggerMap', () => {
    it('adds, queries, and deletes trigger elements by id', () => {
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
    it('keeps popup open inside trough and closes when moving away from opposite side', () => {
      const onClose = vi.fn();
      const ref = document.createElement('button');
      const floating = document.createElement('div');
      ref.getBoundingClientRect = () =>
        ({ left: 100, right: 200, top: 100, bottom: 130, width: 100, height: 30, x: 100, y: 100 }) as DOMRect;
      floating.getBoundingClientRect = () =>
        ({ left: 80, right: 220, top: 140, bottom: 240, width: 140, height: 100, x: 80, y: 140 }) as DOMRect;

      const handleClose = safePolygon();
      const onMove = handleClose({
        x: 150,
        y: 130,
        placement: 'bottom',
        elements: { domReference: ref, floating },
        onClose,
      });

      // Moving into the trough between trigger bottom (130) and floating top (140)
      onMove(new MouseEvent('mousemove', { clientX: 150, clientY: 135 }));
      expect(onClose).not.toHaveBeenCalled();

      // Leaving from the top (opposite side of 'bottom' placement)
      const onMoveOpposite = handleClose({
        x: 150,
        y: 100,
        placement: 'bottom',
        elements: { domReference: ref, floating },
        onClose,
      });
      onMoveOpposite(new MouseEvent('mousemove', { clientX: 150, clientY: 80 }));
      expect(onClose).toHaveBeenCalledTimes(1);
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

      // Escape while IME composing must NOT dismiss
      const composingEsc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      Object.defineProperty(composingEsc, 'isComposing', { value: true });
      getByTestId('inside-input').dispatchEvent(composingEsc);
      expect(getByTestId('floating')).toBeInTheDocument();

      // Normal Escape dismisses and returns focus to trigger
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

      // Press starts inside floating, releases outside, then click fires outside
      await fireEvent.pointerDown(insideInput, { button: 0, pointerType: 'mouse' });
      await fireEvent.pointerUp(outsideBtn, { button: 0, pointerType: 'mouse' });
      await fireEvent.click(outsideBtn, { detail: 1 });

      // Drag-out must NOT close the popup
      expect(getByTestId('floating')).toBeInTheDocument();

      // A genuine outside press (pointerdown + pointerup + click outside) DOES close it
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
