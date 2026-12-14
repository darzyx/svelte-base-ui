import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PopupListConformanceHost from './__fixtures__/PopupListConformanceHost.svelte';

export type PopupListKind = 'menu' | 'select' | 'combobox';

const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);

export interface PopupListConformanceConfig {
  kind: PopupListKind;
  itemRole: 'menuitem' | 'option';
  focusModel?: 'dom' | 'virtual';
  selectable?: boolean;
  spaceActivates?: boolean;
  enterSpaceOpen?: boolean;
  homeEnd?: boolean;
  typeahead?: boolean;
  triggerClickCloses?: boolean;
  listEnd: 'wrap' | 'stop' | 'escape';
}

/**
 * Svelte 5 port of upstream `popupListConformanceTests.tsx`.
 * Tests shared pointer, keyboard, opening, boundary, and dismissal invariants across
 * `Menu`, `Select`, and `Combobox`.
 */
export function describePopupListConformance(config: PopupListConformanceConfig): void {
  const {
    kind,
    itemRole,
    focusModel = 'dom',
    selectable = false,
    spaceActivates = true,
    enterSpaceOpen = true,
    homeEnd = true,
    typeahead = true,
    triggerClickCloses = true,
    listEnd,
  } = config;

  const getTrigger = () => screen.getByTestId('trigger');
  const getItem = (index: number) => screen.getByRole(itemRole, { name: ITEMS[index] });

  function getHighlightedIndex(): number {
    const highlighted = screen
      .queryAllByRole(itemRole)
      .filter((item) => item.hasAttribute('data-highlighted'));
    if (highlighted.length > 1) {
      throw new Error(`Popup list conformance: ${highlighted.length} items are highlighted.`);
    }
    return highlighted.length ? ITEMS.indexOf(highlighted[0]!.textContent?.trim() ?? '') : -1;
  }

  function getFocusOwner(): 'trigger' | 'item' | 'popup' | 'outside' {
    const active = document.activeElement;
    if (active === getTrigger()) return 'trigger';
    if (screen.queryAllByRole(itemRole).some((item) => item.contains(active))) return 'item';
    if (screen.queryByTestId('popup')?.contains(active)) return 'popup';
    return 'outside';
  }

  async function expectNoHighlight() {
    await waitFor(() => {
      expect(getHighlightedIndex()).toBe(-1);
      if (focusModel === 'virtual') {
        expect(getTrigger()).not.toHaveAttribute('aria-activedescendant');
      }
    });
  }

  async function expectFocusOnItem(index: number) {
    const item = getItem(index);
    await waitFor(() => {
      expect(getHighlightedIndex()).toBe(index);
      if (focusModel === 'virtual') {
        expect(getTrigger()).toHaveFocus();
        expect(getTrigger()).toHaveAttribute('aria-activedescendant', item.id);
      } else {
        expect(item).toHaveFocus();
      }
    });
  }

  async function waitForOpen() {
    await waitFor(() => {
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getAllByRole(itemRole)[0]).toBeVisible();
    });
  }

  async function waitForClosed() {
    await waitFor(() => {
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');
    });
  }

  async function openWithMouse(user: ReturnType<typeof userEvent.setup>) {
    await user.click(getTrigger());
    await waitForOpen();
  }

  async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>): Promise<number> {
    getTrigger().focus();
    await user.keyboard('{ArrowDown}');
    await waitForOpen();
    await waitFor(() => {
      expect(getHighlightedIndex()).toBeGreaterThanOrEqual(0);
    });
    const idx = getHighlightedIndex();
    await expectFocusOnItem(idx);
    return idx;
  }

  describe(`Popup list conformance (${kind})`, () => {
    describe('pointer', () => {
      it('highlights and focuses the hovered item', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithMouse(user);

        await user.hover(getItem(2));
        await expectFocusOnItem(2);
      });

      it('clears the highlight when the pointer leaves the list without leaving focus on an item', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });
        await openWithMouse(user);

        await user.hover(getItem(1));
        await waitFor(() => {
          expect(getHighlightedIndex()).toBe(1);
        });

        await user.hover(screen.getByTestId('after'));
        await expectNoHighlight();
        await waitFor(() => {
          expect(getFocusOwner()).toBe(focusModel === 'virtual' ? 'trigger' : 'popup');
        });
        await user.keyboard('{Enter}');
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('continues keyboard navigation from the hovered item', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithMouse(user);

        await user.hover(getItem(4));
        await expectFocusOnItem(4);

        await user.keyboard('{ArrowDown}');
        await expectFocusOnItem(5);
      });

      it('activates the hovered item with Enter', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });
        await openWithMouse(user);

        await user.hover(getItem(6));
        await expectFocusOnItem(6);

        await user.keyboard('{Enter}');
        await waitForClosed();
        if (selectable) {
          expect(onValueChange.mock.calls.map(([v]) => v)).toEqual([ITEMS[6]]);
        } else {
          expect(onItemClick).toHaveBeenCalledWith(ITEMS[6]);
        }
      });

      it('lets the pointer take the highlight back after keyboard navigation', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithKeyboard(user);
        await user.keyboard('{ArrowDown}{ArrowDown}');
        await expectFocusOnItem(2);

        await user.hover(getItem(1));
        await expectFocusOnItem(1);
      });

      it('keeps the highlight when a touch scroll starts on the highlighted item', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithMouse(user);
        await user.hover(getItem(2));
        await waitFor(() => {
          expect(getHighlightedIndex()).toBe(2);
        });

        const touched = getItem(2);
        fireEvent.pointerDown(touched, { pointerType: 'touch' });
        fireEvent.pointerCancel(touched, { pointerType: 'touch' });
        fireEvent.pointerLeave(touched, {
          pointerType: 'touch',
          relatedTarget: screen.getByTestId('after'),
        });
        await Promise.resolve();
        expect(getHighlightedIndex()).toBe(2);
      });

      it('does not activate a disabled item', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          disabledItems: [ITEMS[1]],
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });
        await openWithMouse(user);
        expect(getItem(1)).toHaveAttribute('aria-disabled', 'true');

        await user.click(getItem(1));
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');

        await user.click(getItem(2));
        await waitForClosed();
        if (selectable) {
          expect(onValueChange.mock.calls.map(([v]) => v)).toEqual([ITEMS[2]]);
        } else {
          expect(onItemClick).toHaveBeenCalledWith(ITEMS[2]);
        }
      });

      it('ignores right clicks on the trigger and on items', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });

        await user.pointer({ keys: '[MouseRight]', target: getTrigger() });
        expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');

        await openWithMouse(user);
        await user.pointer({ keys: '[MouseRight]', target: getItem(2) });
        expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });
    });

    describe('opening & keyboard', () => {
      it('starts without a highlight after a pointer opening', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithMouse(user);

        await expectNoHighlight();
        await waitFor(() => {
          expect(getFocusOwner()).toBe(focusModel === 'virtual' ? 'trigger' : 'popup');
        });

        await user.keyboard('{ArrowDown}');
        await expectFocusOnItem(0);
      });

      it('starts fresh when reopened after Escape', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithKeyboard(user);
        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Escape}');
        await waitForClosed();

        await openWithMouse(user);
        await expectNoHighlight();
      });
      it('opens on the first item with ArrowDown and last item with ArrowUp', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });

        getTrigger().focus();
        await user.keyboard('{ArrowDown}');
        await waitForOpen();
        await expectFocusOnItem(0);

        await user.keyboard('{Escape}');
        await waitForClosed();

        getTrigger().focus();
        await user.keyboard('{ArrowUp}');
        await waitForOpen();
        await expectFocusOnItem(ITEMS.length - 1);
      });

      it('opens past a disabled first item', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind, disabledItems: [ITEMS[0]] });

        const start = await openWithKeyboard(user);
        expect(start).toBe(1);
      });

      if (enterSpaceOpen) {
        it.each(['{Enter}', ' '])('opens with %s without activating an item', async (key) => {
          const user = userEvent.setup();
          const onItemClick = vi.fn();
          const onValueChange = vi.fn();
          render(PopupListConformanceHost, {
            kind,
            rootProps: selectable ? { onValueChange } : {},
            onItemClick,
          });
          getTrigger().focus();

          await user.keyboard(key);
          await waitForOpen();
          expect(onItemClick).not.toHaveBeenCalled();
          expect(onValueChange).not.toHaveBeenCalled();
        });
      }

      if (selectable) {
        it.each(['{ArrowDown}', '{ArrowUp}'])('opens on the selected item with %s', async (key) => {
          const user = userEvent.setup();
          render(PopupListConformanceHost, {
            kind,
            rootProps: { defaultValue: ITEMS[8] },
          });

          getTrigger().focus();
          await user.keyboard(key);
          await waitForOpen();

          await waitFor(() => {
            expect(getHighlightedIndex()).toBe(8);
          });
        });

        it('marks only the selected item as selected', async () => {
          const user = userEvent.setup();
          render(PopupListConformanceHost, {
            kind,
            rootProps: { defaultValue: ITEMS[8] },
          });
          await openWithMouse(user);

          expect(getItem(8)).toHaveAttribute('aria-selected', 'true');
          expect(getItem(2)).toHaveAttribute('aria-selected', 'false');
        });
      }

      it('moves highlight and focus one item at a time with ArrowDown / ArrowUp', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        const start = await openWithKeyboard(user);

        await user.keyboard('{ArrowDown}');
        await expectFocusOnItem(start + 1);

        await user.keyboard('{ArrowUp}');
        await expectFocusOnItem(start);
      });

      it('stops on a disabled item while navigating', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind, disabledItems: [ITEMS[2]] });
        const start = await openWithKeyboard(user);
        expect(start).toBe(0);

        await user.keyboard('{ArrowDown}');
        await expectFocusOnItem(1);
        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(getHighlightedIndex()).toBe(2);
        });
        await user.keyboard('{ArrowUp}');
        await expectFocusOnItem(1);
      });

      if (homeEnd) {
        it('moves the highlight to the last and first items with End and Home', async () => {
          const user = userEvent.setup();
          render(PopupListConformanceHost, { kind });
          await openWithKeyboard(user);

          await user.keyboard('{End}');
          await expectFocusOnItem(ITEMS.length - 1);

          await user.keyboard('{Home}');
          await expectFocusOnItem(0);
        });

        it('moves to disabled ends with End and Home', async () => {
          const user = userEvent.setup();
          render(PopupListConformanceHost, {
            kind,
            disabledItems: [ITEMS[0], ITEMS[ITEMS.length - 1]],
          });
          await openWithKeyboard(user);

          await user.keyboard('{End}');
          await waitFor(() => {
            expect(getHighlightedIndex()).toBe(ITEMS.length - 1);
          });

          await user.keyboard('{Home}');
          await waitFor(() => {
            expect(getHighlightedIndex()).toBe(0);
          });
        });
      }

      if (typeahead) {
        it('starts a new typeahead search after a pause', async () => {
          vi.useFakeTimers();
          try {
            const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
            const items = ['Alpha', 'Bravo', 'Charlie'];
            render(PopupListConformanceHost, { kind, items });
            getTrigger().focus();
            await user.keyboard('{ArrowDown}');
            await waitForOpen();

            await user.keyboard('b');
            await waitFor(() => {
              const highlighted = screen
                .queryAllByRole(itemRole)
                .find((el) => el.hasAttribute('data-highlighted'));
              expect(highlighted?.textContent?.trim()).toBe('Bravo');
            });

            await vi.advanceTimersByTimeAsync(1000);
            await user.keyboard('c');
            await waitFor(() => {
              const highlighted = screen
                .queryAllByRole(itemRole)
                .find((el) => el.hasAttribute('data-highlighted'));
              expect(highlighted?.textContent?.trim()).toBe('Charlie');
            });
          } finally {
            vi.useRealTimers();
          }
        });
      }

      it('prevents the default scrolling of navigation keys', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await expectFocusOnItem(await openWithKeyboard(user));

        for (const key of homeEnd
          ? ['ArrowDown', 'ArrowUp', 'End', 'Home']
          : ['ArrowDown', 'ArrowUp']) {
          const target = document.activeElement ?? document.body;
          expect(await fireEvent.keyDown(target, { key })).toBe(false);
        }
      });

      it.each(spaceActivates ? ['{Enter}', ' '] : ['{Enter}'])(
        'activates the highlighted item once with %s and restores focus to trigger',
        async (key) => {
          const user = userEvent.setup();
          const onItemClick = vi.fn();
          const onValueChange = vi.fn();
          render(PopupListConformanceHost, {
            kind,
            rootProps: selectable ? { onValueChange } : {},
            onItemClick,
          });
          const start = await openWithKeyboard(user);
          await user.keyboard('{ArrowDown}');
          await expectFocusOnItem(start + 1);

          await user.keyboard(key);
          await waitForClosed();
          if (selectable) {
            expect(onValueChange.mock.calls.map(([v]) => v)).toEqual([ITEMS[start + 1]]);
          } else {
            expect(onItemClick).toHaveBeenCalledTimes(1);
            expect(onItemClick).toHaveBeenCalledWith(ITEMS[start + 1]);
          }
          await waitFor(() => {
            expect(getTrigger()).toHaveFocus();
          });
        },
      );

      it('does not submit a surrounding form when activating an item with Enter', async () => {
        const user = userEvent.setup();
        const onFormSubmit = vi.fn();
        render(PopupListConformanceHost, { kind, inForm: true, onFormSubmit });

        await openWithKeyboard(user);
        await user.keyboard('{Enter}');
        await waitForClosed();
        expect(onFormSubmit).not.toHaveBeenCalled();
      });
    });

    describe('boundaries & edge cases', () => {
      it('handles navigating past the first item according to listEnd policy', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        await openWithKeyboard(user);
        await expectFocusOnItem(0);

        await user.keyboard('{ArrowUp}');
        if (listEnd === 'wrap') {
          await expectFocusOnItem(ITEMS.length - 1);
        } else if (listEnd === 'stop') {
          await expectFocusOnItem(0);
        } else if (listEnd === 'escape') {
          await waitFor(() => {
            expect(getTrigger().getAttribute('aria-activedescendant')).toBeNull();
            expect(
              screen.getAllByRole(itemRole).every((el) => !el.hasAttribute('data-highlighted')),
            ).toBe(true);
          });
          // Pressing ArrowUp again enters from the end of the list
          await user.keyboard('{ArrowUp}');
          await expectFocusOnItem(ITEMS.length - 1);
        }
      });

      it('handles navigating past the last item according to listEnd policy', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind });
        const trigger = getTrigger();
        trigger.focus();
        await user.keyboard('{ArrowUp}');
        await waitForOpen();
        await expectFocusOnItem(ITEMS.length - 1);

        await user.keyboard('{ArrowDown}');
        if (listEnd === 'wrap') {
          await expectFocusOnItem(0);
        } else if (listEnd === 'stop') {
          await expectFocusOnItem(ITEMS.length - 1);
        } else if (listEnd === 'escape') {
          await waitFor(() => {
            expect(getTrigger().getAttribute('aria-activedescendant')).toBeNull();
            expect(
              screen.getAllByRole(itemRole).every((el) => !el.hasAttribute('data-highlighted')),
            ).toBe(true);
          });
          // Pressing ArrowDown again re-enters at the first item
          await user.keyboard('{ArrowDown}');
          await expectFocusOnItem(0);
        }
      });

      it('handles navigation keys safely when the list is empty', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        render(PopupListConformanceHost, { kind, items: [], onItemClick });
        const trigger = getTrigger();
        await user.click(trigger);
        await waitFor(() => {
          expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');
          expect(screen.getByTestId('popup')).toBeVisible();
        });

        await user.keyboard('{ArrowDown}{ArrowUp}{Home}{End}{Enter}');
        expect(onItemClick).not.toHaveBeenCalled();
      });

      it('keeps a single item reachable and activatable', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          items: [ITEMS[0]!],
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });

        await openWithKeyboard(user);
        await expectFocusOnItem(0);
        await user.keyboard('{Enter}');
        await waitForClosed();
        if (selectable) {
          expect(onValueChange.mock.calls.map(([v]) => v)).toEqual([ITEMS[0]]);
        } else {
          expect(onItemClick).toHaveBeenCalledWith(ITEMS[0]);
        }
      });

      it('does not activate anything when every item is disabled', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          disabledItems: ITEMS,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });

        getTrigger().focus();
        await user.keyboard('{ArrowDown}');
        await waitForOpen();
        await user.keyboard('{ArrowDown}{ArrowUp}{Enter}');

        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(['trigger', 'item', 'popup']).toContain(getFocusOwner());
      });
    });

    describe('dismissal', () => {
      it('closes on Escape without committing and keeps focus on the trigger', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });

        await openWithKeyboard(user);
        await user.keyboard('{ArrowDown}{Escape}');

        await waitForClosed();
        await waitFor(() => {
          expect(getTrigger()).toHaveFocus();
        });
        expect(getTrigger()).not.toHaveAttribute('aria-activedescendant');
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('closes on Tab without committing, and moves focus past the trigger', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });
        await openWithKeyboard(user);
        await user.keyboard('{ArrowDown}{Tab}');

        await waitForClosed();
        await waitFor(() => {
          expect(screen.getByTestId('after')).toHaveFocus();
        });
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('closes on Shift+Tab without committing, and moves focus to the element before the popup', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });
        await openWithKeyboard(user);
        await user.keyboard('{ArrowDown}{Shift>}{Tab}{/Shift}');

        await waitForClosed();
        await waitFor(() => {
          expect(
            screen.getByTestId(focusModel === 'virtual' ? 'before' : 'trigger'),
          ).toHaveFocus();
        });
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('closes on an outside press without committing', async () => {
        const user = userEvent.setup();
        const onItemClick = vi.fn();
        const onValueChange = vi.fn();
        render(PopupListConformanceHost, {
          kind,
          rootProps: selectable ? { onValueChange } : {},
          onItemClick,
        });

        await openWithMouse(user);
        await user.hover(getItem(1));
        await fireEvent.pointerDown(document.body);
        await fireEvent.mouseDown(document.body);
        await user.click(document.body);

        await waitForClosed();
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
      });

      if (triggerClickCloses) {
        it('closes when the trigger is clicked again', async () => {
          const user = userEvent.setup();
          render(PopupListConformanceHost, { kind });
          await openWithMouse(user);

          await user.click(getTrigger());
          await waitForClosed();
        });
      }

      it('closes only itself on Escape inside a Dialog', async () => {
        const user = userEvent.setup();
        render(PopupListConformanceHost, { kind, inDialog: true });
        await Promise.resolve();
        await Promise.resolve();

        await openWithKeyboard(user);
        await user.keyboard('{Escape}');

        await waitForClosed();
        expect(screen.getByTestId('dialog')).toBeVisible();
      });
    });
  });
}
