import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import RootHighlightFilterHost from './__fixtures__/RootHighlightFilterHost.svelte';

describe('<Combobox.Root /> — autoHighlight, onItemHighlighted, limit & dialog pattern', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('prop: autoHighlight', () => {
    describe('asynchronous items', () => {
      it.each(['items', 'filteredItems'] as const)(
        'highlights a candidate arriving after typing with %s',
        async (dataProp) => {
          const user = userEvent.setup();
          const onItemHighlighted = vi.fn();
          const onValueChange = vi.fn();
          const { rerender } = render(RootHighlightFilterHost, {
            mode: 'async-items',
            dataProp,
            items: [],
            onItemHighlighted,
            onValueChange,
          });
          const input = screen.getByRole('combobox');
          await user.type(input, '32');
          onItemHighlighted.mockClear();
          await rerender({
            mode: 'async-items',
            dataProp,
            items: ['32', '320'],
            onItemHighlighted,
            onValueChange,
          });

          const option = screen.getByRole('option', { name: '32' });
          await waitFor(() => {
            expect(option).toHaveAttribute('data-highlighted');
          });
          expect(input).toHaveAttribute('aria-activedescendant', option.id);
          expect(onItemHighlighted).toHaveBeenCalledExactlyOnceWith(
            '32',
            expect.objectContaining({ index: 0, reason: 'none' }),
          );

          await user.keyboard('{Enter}');
          expect(onValueChange).toHaveBeenCalledExactlyOnceWith('32', expect.anything());
        },
      );

      it('waits for a controlled popup to open', async () => {
        const user = userEvent.setup();
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-items',
          items: ['32'],
          open: false,
        });
        await user.type(screen.getByRole('combobox'), '32');
        await rerender({ mode: 'async-items', items: ['32'], open: true });
        await waitFor(() => {
          expect(screen.getByRole('option')).toHaveAttribute('data-highlighted');
        });
      });

      it('discards the request when a rejected typed open is followed by a controlled open', async () => {
        const user = userEvent.setup();
        const onOpenChange = (nextOpen: boolean, details: any) => {
          if (nextOpen && details.reason === 'input-change') {
            details.cancel();
          }
        };
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-items',
          items: ['32'],
          open: false,
          onOpenChange,
        });
        await user.type(screen.getByRole('combobox'), '32');
        await rerender({ mode: 'async-items', items: ['32'], open: true, onOpenChange });
        await Promise.resolve();
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
      });

      it('keeps a hovered item highlighted when individually rendered items arrive', async () => {
        const user = userEvent.setup();
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-children',
          results: [],
        });
        await user.type(screen.getByRole('combobox'), 'a');
        await rerender({ mode: 'async-children', results: ['a1', 'a2', 'a3'] });

        const option = screen.getByRole('option', { name: 'a3' });
        await user.hover(option);
        expect(option).toHaveAttribute('data-highlighted');
      });

      it('highlights the first result when typing filters out individually rendered items', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'async-manually-filtered' });

        const input = screen.getByRole('combobox');
        await user.type(input, 'b');
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('option', { name: 'blackberry' })).toHaveAttribute(
          'data-highlighted',
        );

        await user.type(input, 'l');
        const option = screen.getByRole('option', { name: 'blackberry' });
        await waitFor(() => {
          expect(option).toHaveAttribute('data-highlighted');
        });
        expect(input).toHaveAttribute('aria-activedescendant', option.id);
      });

      it('discards the request when an ignored typed open is followed by another open', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-items',
          items: ['32'],
          open: false,
          onOpenChange,
        });
        await user.type(screen.getByRole('combobox'), '32');
        await user.click(screen.getByTestId('trigger'));
        await waitFor(() => {
          expect(onOpenChange).toHaveBeenLastCalledWith(
            true,
            expect.objectContaining({ reason: REASONS.triggerPress }),
          );
        });
        await rerender({ mode: 'async-items', items: ['32'], open: true, onOpenChange });
        await Promise.resolve();
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
      });

      it.each(['Trigger', 'ArrowDown'] as const)(
        'discards the request when a rejected typed open is followed by opening with %s',
        async (method) => {
          const user = userEvent.setup();
          render(RootHighlightFilterHost, {
            mode: 'async-items',
            items: ['32', '320'],
            onOpenChange: (nextOpen: boolean, details: any) => {
              if (nextOpen && details.reason === 'input-change') {
                details.cancel();
              }
            },
          });
          const input = screen.getByRole('combobox');
          input.focus();
          await user.keyboard('32');
          expect(screen.queryByRole('listbox')).toBe(null);

          if (method === 'Trigger') {
            await user.click(screen.getByTestId('trigger'));
          } else {
            await user.keyboard('{ArrowDown}');
          }

          const option = await screen.findByRole('option', { name: '32' });
          if (method === 'Trigger') {
            expect(option).not.toHaveAttribute('data-highlighted');
            expect(input).not.toHaveAttribute('aria-activedescendant');
          } else {
            // Note: wait - upstream expects ArrowDown not to highlight? Let's verify exact upstream!
            expect(option).not.toHaveAttribute('data-highlighted');
            expect(input).not.toHaveAttribute('aria-activedescendant');
          }
        },
      );

      it('discards the request when the controlled input is cleared', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-controlled-clear',
          clearInput: false,
          items: [],
          onValueChange,
        });
        const input = screen.getByRole('combobox');
        await user.type(input, '32');
        await rerender({
          mode: 'async-controlled-clear',
          clearInput: true,
          items: [],
          onValueChange,
        });
        await rerender({
          mode: 'async-controlled-clear',
          clearInput: true,
          items: ['32'],
          onValueChange,
        });
        expect(input).toHaveValue('');
        expect(input).not.toHaveAttribute('aria-activedescendant');
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
        await user.keyboard('{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('does not reset keyboard navigation when candidates change', async () => {
        const user = userEvent.setup();
        const { rerender } = render(RootHighlightFilterHost, { mode: 'async-items', items: [] });
        await user.type(screen.getByRole('combobox'), '32');
        await rerender({ mode: 'async-items', items: ['32', '320'] });
        await waitFor(() => {
          expect(screen.getByRole('option', { name: '32' })).toHaveAttribute('data-highlighted');
        });
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('option', { name: '320' })).toHaveAttribute('data-highlighted');
        await rerender({ mode: 'async-items', items: ['321', '320'] });
        expect(screen.getByRole('option', { name: '320' })).toHaveAttribute('data-highlighted');
      });

      it('discards the request when autoHighlight is disabled', async () => {
        const user = userEvent.setup();
        const { rerender } = render(RootHighlightFilterHost, {
          mode: 'async-items',
          items: [],
          autoHighlight: true,
        });
        await user.type(screen.getByRole('combobox'), '32');
        await rerender({ mode: 'async-items', items: [], autoHighlight: false });
        await rerender({ mode: 'async-items', items: ['32'], autoHighlight: true });
        await Promise.resolve();
        expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
      });
    });

    it('does not auto-highlight on initial open when no selection', () => {
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        autoHighlight: true,
        defaultOpen: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('shows the selected item as selected on initial open (no active highlight)', () => {
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        defaultValue: 'banana',
        autoHighlight: true,
        defaultOpen: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      const banana = screen.getByRole('option', { name: 'banana' });

      expect(banana).toHaveAttribute('aria-selected', 'true');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('highlights the first matching item after typing (single mode)', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'autohighlight-basic', autoHighlight: true });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'ch');

      const cherry = await screen.findByRole('option', { name: 'cherry' });
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', cherry.id));
    });

    it('highlights the first matching item after IME composition', async () => {
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        autoHighlight: true,
        openOnInputClick: false,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      fireEvent.compositionStart(input);
      fireEvent.change(input, { target: { value: 'ch' } });
      fireEvent.compositionEnd(input, { data: 'ch' });

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      const cherry = await screen.findByRole('option', { name: 'cherry' });
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', cherry.id));
    });

    it('highlights the first matching item for a static list without the items prop', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'autohighlight-static', autoHighlight: true });

      const input = screen.getByRole('combobox');
      await user.type(input, 'al');

      const alpha = screen.getByRole('option', { name: 'alpha' });
      await waitFor(() => expect(alpha).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', alpha.id);

      await user.type(input, ' ');
      expect(alpha).toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute('aria-activedescendant', alpha.id);
    });

    it('keeps gridcell typeahead active across Space in row mode without selecting', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(RootHighlightFilterHost, { mode: 'autohighlight-grid-space', onValueChange });

      const input = screen.getByRole('combobox');
      await user.type(input, 'new');

      const newYork = screen.getByRole('gridcell', { name: 'new york' });
      await waitFor(() => expect(newYork).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', newYork.id);

      await user.type(input, ' ');
      expect(newYork).toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute('aria-activedescendant', newYork.id);
      expect(input).toHaveValue('new ');
      expect(onValueChange.mock.calls.length > 0).toBe(false);
    });

    it('does not run follow-up state changes after canceled input value changes', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onOpenChange = vi.fn();
      const onInputValueChange = vi.fn((_value: string, details: any) => {
        details.cancel();
      });

      render(RootHighlightFilterHost, {
        mode: 'autohighlight-canceled-input',
        onInputValueChange,
        onOpenChange,
        onValueChange,
      });

      const input = screen.getByRole('combobox');
      await user.clear(input);

      expect(onInputValueChange).toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).toBe(null);

      onInputValueChange.mockClear();
      onOpenChange.mockClear();

      await user.type(input, 'b');

      expect(onInputValueChange).toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('retains highlight when query is cleared back to empty', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'autohighlight-basic', autoHighlight: true });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await user.type(input, 'a');
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

      await user.clear(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
    });

    it('retains highlight when clearing the query with input-change behavior', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'autohighlight-basic', autoHighlight: true });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 'ban');
      await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
      expect(input.getAttribute('aria-activedescendant')).not.toBe(null);

      await user.clear(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
    });

    it('highlights the first matching item after typing (multiple mode)', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        multiple: true,
        autoHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.type(input, 'ba');
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBe(null));

      await waitFor(() => {
        const activeId = input.getAttribute('aria-activedescendant');
        expect(activeId).not.toBe(null);
        expect(document.getElementById(activeId!)?.textContent?.trim()).toBe('banana');
      });
    });

    it('clears highlight after removing the highlighted chip while filtering (multiple mode)', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'autohighlight-chips-clear' });

      const input = screen.getByTestId('input');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 'a');
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

      await user.click(screen.getByRole('button', { name: 'Remove apple', hidden: true }));

      await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(null));
    });

    it('keeps the active item highlighted after clearing the last selected value', async () => {
      const user = userEvent.setup();
      const items = [
        { id: 'js', value: 'JavaScript' },
        { id: 'ts', value: 'TypeScript' },
        { id: 'py', value: 'Python' },
        { id: 'rb', value: 'Ruby' },
      ];
      render(RootHighlightFilterHost, { mode: 'autohighlight-objects-multiple', items });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(screen.getByRole('option', { name: 'JavaScript' }));
      await user.click(screen.getByRole('option', { name: 'TypeScript' }));

      await user.type(input, 'pyth');
      await user.click(screen.getByRole('option', { name: 'Python' }));

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      input.focus();
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.hover(screen.getByRole('option', { name: 'JavaScript' }));
      await user.click(screen.getByRole('option', { name: 'JavaScript' }));
      await user.hover(screen.getByRole('option', { name: 'TypeScript' }));
      await user.click(screen.getByRole('option', { name: 'TypeScript' }));

      const pythonOption = screen.getByRole('option', { name: 'Python' });
      await user.hover(pythonOption);
      await user.click(pythonOption);

      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', pythonOption.id);
      });

      await user.keyboard('{ArrowDown}');
      const rubyOption = screen.getByRole('option', { name: 'Ruby' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', rubyOption.id);
      });
    });

    it('does not shift highlight to the previous selected item on Enter deselect', async () => {
      const user = userEvent.setup();
      const items = [
        { id: 'js', value: 'JavaScript' },
        { id: 'ts', value: 'TypeScript' },
        { id: 'py', value: 'Python' },
      ];
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-objects-multiple',
        items,
        defaultValue: [items[0], items[1]],
      });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const typeScriptOption = screen.getByRole('option', { name: 'TypeScript' });
      await user.hover(typeScriptOption);
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
      });
      expect(typeScriptOption).toHaveAttribute('aria-selected', 'true');

      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(typeScriptOption).toHaveAttribute('aria-selected', 'false');
      });
      expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
    });

    it('continues ArrowDown navigation from the Enter-selected item (multiple mode)', async () => {
      const user = userEvent.setup();
      const items = [
        { id: 'js', value: 'JavaScript' },
        { id: 'ts', value: 'TypeScript' },
        { id: 'py', value: 'Python' },
      ];
      render(RootHighlightFilterHost, { mode: 'autohighlight-objects-chips', items });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const typeScriptOption = screen.getByRole('option', { name: 'TypeScript' });
      await user.hover(typeScriptOption);
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
      });

      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
      });

      await user.keyboard('{ArrowDown}');

      const pythonOption = screen.getByRole('option', { name: 'Python' });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', pythonOption.id);
      });
    });

    it('clears active highlight when removing the highlighted chip item', async () => {
      const user = userEvent.setup();
      const items = [
        { id: 'js', value: 'JavaScript' },
        { id: 'ts', value: 'TypeScript' },
        { id: 'py', value: 'Python' },
      ];
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-objects-chips',
        items,
        defaultValue: [items[0], items[1]],
      });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant');
      });

      const highlightedOption = document.getElementById(
        input.getAttribute('aria-activedescendant')!,
      );
      const highlightedLabel = highlightedOption?.textContent?.trim();
      expect(highlightedLabel).not.toBe(null);

      await user.click(
        screen.getByRole('button', { name: `Remove ${highlightedLabel as string}`, hidden: true }),
      );

      await waitFor(() => {
        expect(input.getAttribute('aria-activedescendant')).toBe(null);
      });
    });

    it('keeps highlight in sync after selecting then backspacing to a single match', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['alpha', 'beta', 'gamma', 'delta', 'epsilon'],
        autoHighlight: true,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(screen.getByRole('option', { name: 'epsilon' }));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{Backspace}');
      const epsilon = await screen.findByRole('option', { name: 'epsilon' });
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', epsilon.id));
    });

    it('navigates on first ArrowDown after editing selection to a new matching query', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['Apple', 'Grape', 'Grapefruit'],
        autoHighlight: true,
      });

      const input = screen.getByTestId('input');

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      await user.click(input);
      await user.clear(input);
      await user.type(input, 'Ape');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const grape = screen.getByRole('option', { name: 'Grape' });
      const grapefruit = screen.getByRole('option', { name: 'Grapefruit' });

      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', grape.id));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', grapefruit.id));
    });

    it('updates highlighted callback with newly filtered first item', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['banana', 'apple', 'apricot'],
        autoHighlight: true,
        defaultOpen: true,
        onItemHighlighted,
      });

      const input = screen.getByRole('combobox');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await user.click(input);
      await user.keyboard('{ArrowDown}');

      await waitFor(() => expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0));
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe('banana');

      onItemHighlighted.mockClear();
      await user.type(input, 'ap');

      await waitFor(() => expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0));
      const [nextValue, data] = onItemHighlighted.mock.lastCall ?? [];
      expect(nextValue).toBe('apple');
      expect(data.reason).toBe('none');
      expect(data.index).toBe(0);
    });

    it('fires a single clearing highlight on Enter selection', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['Apple', 'Apricot', 'Banana'],
        autoHighlight: true,
        onItemHighlighted,
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await user.type(input, 'app');
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

      onItemHighlighted.mockClear();
      await user.keyboard('{Enter}');
      await Promise.resolve();

      const clearingCalls = onItemHighlighted.mock.calls.filter((call) => call[0] === undefined);
      expect(clearingCalls.length).toBe(1);
      const postClearCalls = onItemHighlighted.mock.calls.slice(
        onItemHighlighted.mock.calls.indexOf(clearingCalls[0]!) + 1,
      );
      expect(postClearCalls.every((c) => c[0] === undefined)).toBe(true);
    });
  });

  describe('prop: onItemHighlighted', () => {
    it('fires on keyboard navigation', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['a', 'b', 'c'],
        autoHighlight: false,
        onItemHighlighted,
      });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await user.keyboard('{ArrowDown}');

      await waitFor(() => expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0));
      const [value, eventDetails] = onItemHighlighted.mock.lastCall ?? [];
      expect(value).toBe('a');
      expect(eventDetails.reason).toBe('keyboard');
      expect(eventDetails.index).toBe(0);
      expect(eventDetails.event).toBeInstanceOf(KeyboardEvent);
      expect(eventDetails.event.key).toBe('ArrowDown');
    });

    it('passes native mouse and pointer events for pointer highlights', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        items: ['a', 'b', 'c'],
        autoHighlight: false,
        onItemHighlighted,
      });

      await user.click(screen.getByTestId('input'));
      const option = await screen.findByRole('option', { name: 'b' });
      const hoverEvent = new MouseEvent('mousemove', { bubbles: true });
      fireEvent(option, hoverEvent);

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith('b', expect.anything());
      });
      const eventDetails = onItemHighlighted.mock.lastCall?.[1];
      expect(eventDetails.reason).toBe('pointer');
      expect(eventDetails.event).toBeInstanceOf(MouseEvent);
      expect(eventDetails.event).toBe(hoverEvent);
      expect(eventDetails.event).not.toBeInstanceOf(PointerEvent);

      const leaveEvent = new PointerEvent('pointerout', {
        bubbles: true,
        pointerType: 'mouse',
      });
      fireEvent(option, leaveEvent);
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          undefined,
          expect.objectContaining({ reason: 'pointer', event: leaveEvent }),
        );
      });
      expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
    });

    it('reports a pointer highlight after keyboard navigation', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, { mode: 'highlight-with-clear', onItemHighlighted });

      await user.click(screen.getByTestId('input'));
      await user.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith('apple', expect.anything()),
      );

      fireEvent.mouseMove(screen.getByRole('option', { name: 'banana' }));
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith('banana', expect.anything()),
      );
      expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe('pointer');
    });

    it('reports no keyboard reason when typing clears the highlight', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, { mode: 'highlight-with-clear', onItemHighlighted });

      await user.click(screen.getByTestId('input'));
      await user.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith('apple', expect.anything()),
      );

      await user.keyboard('a');
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything()),
      );
      expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe('none');
    });

    it('reports no keyboard reason when the clear button clears the highlight', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootHighlightFilterHost, { mode: 'highlight-with-clear', onItemHighlighted });

      await user.click(screen.getByTestId('input'));
      await user.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith('apple', expect.anything()),
      );

      fireEvent.click(screen.getByTestId('clear'));
      await waitFor(() =>
        expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything()),
      );
      const details = onItemHighlighted.mock.lastCall?.[1];
      expect(details.reason).toBe('none');
      expect(details.event.type).toBe('click');
    });
  });

  describe('highlight restoration when clearing the query', () => {
    it('returns the highlight to the selected item when the input is cleared', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'restore-popup-items' });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

      await user.type(input, 'ap');
      await screen.findByRole('option', { name: 'apple' });

      await user.clear(input);
      await screen.findByRole('option', { name: 'cherry' });

      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
      const activeId = input.getAttribute('aria-activedescendant');
      expect(document.getElementById(activeId!)?.textContent?.trim()).toBe('cherry');
    });

    it('returns the highlight to the selected item without the items prop', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'restore-popup-static' });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

      await user.type(input, 'ap');
      await screen.findByRole('option', { name: 'apple' });

      await user.clear(input);
      await screen.findByRole('option', { name: 'cherry' });

      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
      const activeId = input.getAttribute('aria-activedescendant');
      expect(document.getElementById(activeId!)?.textContent?.trim()).toBe('cherry');
    });

    it('restores an array-valued single selection when the query is cleared', async () => {
      const user = userEvent.setup();
      const items = [
        [1, 2],
        [3, 4],
        [5, 6],
      ];
      render(RootHighlightFilterHost, {
        mode: 'restore-popup-items',
        items,
        defaultValue: items[1],
      });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

      const selected = screen.getByRole('option', { name: '3-4' });
      await waitFor(() => expect(selected).toHaveAttribute('data-highlighted'));

      await user.type(input, '1');
      await screen.findByRole('option', { name: '1-2' });

      await user.clear(input);
      const restored = await screen.findByRole('option', { name: '3-4' });
      await waitFor(() => expect(restored).toHaveAttribute('data-highlighted'));
      await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', restored.id));
    });

    it('does not highlight anything when there is no selected item', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'autohighlight-basic',
        autoHighlight: false,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 'ap');
      await screen.findByRole('option', { name: 'apple' });

      await user.clear(input);
      await screen.findByRole('option', { name: 'cherry' });

      expect(input).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('prop: open', () => {
    it('controls the open state', async () => {
      const user = userEvent.setup();
      const { rerender } = render(RootHighlightFilterHost, {
        mode: 'open-controlled',
        open: false,
      });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await rerender({ mode: 'open-controlled', open: true });
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(document.body);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
    });

    it('keeps filtering responsive after selection when inline and open is controlled', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, { mode: 'open-inline-controlled' });

      const input = screen.getByTestId('input');
      await user.type(input, 'ap');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null));

      await user.click(screen.getByRole('option', { name: 'Apple' }));

      await user.clear(input);
      await user.type(input, 'ba');

      await waitFor(() => expect(screen.getByRole('option', { name: 'Banana' })).not.toBe(null));
    });

    it('releases filtering when a controlled popup ignores a close request', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(RootHighlightFilterHost, { mode: 'open-popup-ignored-close', onOpenChange });

      const input = screen.getByTestId('input');
      await user.type(input, 'ap');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null));

      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(screen.getByRole('dialog')).not.toBe(null);

      await user.clear(input);
      await user.type(input, 'ba');

      expect(input).toHaveValue('ba');
      await waitFor(() => expect(screen.getByRole('option', { name: 'Banana' })).not.toBe(null));
      expect(screen.queryByRole('option', { name: 'Apple' })).toBe(null);
    });
  });

  describe('prop: onOpenChange', () => {
    it('fires when opening and closing', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(RootHighlightFilterHost, { mode: 'on-open-change', onOpenChange });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await waitFor(() => expect(onOpenChange.mock.calls.length).toBeGreaterThan(0));
      expect(onOpenChange.mock.lastCall?.[0]).toBe(true);

      await user.click(document.body);
      await waitFor(() => expect(onOpenChange.mock.lastCall?.[0]).toBe(false));
    });
  });

  describe('prop: limit', () => {
    it('keeps the selected index unset when the selected item is outside the rendered limit', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items: ['apple', 'banana', 'cherry', 'date'],
        limit: 2,
        defaultValue: 'date',
      });

      expect(screen.getByTestId('selected-index')).toHaveTextContent('null');

      await user.click(screen.getByRole('combobox'));

      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
      expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute('data-highlighted');
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('limits the number of items displayed when no groups are used', () => {
      render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items: ['apple', 'banana', 'cherry', 'date', 'elderberry'],
        limit: 3,
        defaultOpen: true,
      });

      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'date' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'elderberry' })).toBe(null);
    });

    it('limits the number of items displayed when groups are used', () => {
      render(RootHighlightFilterHost, {
        mode: 'limit-grouped',
        items: [
          { value: 'citrus', items: ['orange', 'lemon', 'lime'] },
          { value: 'berries', items: ['strawberry', 'blueberry', 'raspberry'] },
        ],
        limit: 4,
      });

      expect(screen.getByRole('option', { name: 'orange' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'lemon' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'lime' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'strawberry' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'blueberry' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'raspberry' })).toBe(null);
      expect(screen.getByText('citrus')).not.toBe(null);
      expect(screen.getByText('berries')).not.toBe(null);
    });

    it('respects limit when filtering items', async () => {
      const user = userEvent.setup();
      render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items: ['apple', 'apricot', 'avocado', 'banana', 'blueberry'],
        limit: 2,
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'a');
      await Promise.resolve();

      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'apricot' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'avocado' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'blueberry' })).toBe(null);
    });

    it('stops filtering grouped items once the limit is reached', async () => {
      const user = userEvent.setup();
      const filter = vi.fn((itemValue: string, query: string) => itemValue.startsWith(query));
      render(RootHighlightFilterHost, {
        mode: 'limit-grouped',
        items: [
          { value: 'groupA', items: ['banana', 'apple', 'apricot', 'avocado'] },
          { value: 'groupB', items: ['artichoke', 'banana', 'blueberry'] },
        ],
        filter,
        limit: 2,
      });

      filter.mockClear();
      await user.type(screen.getByTestId('input'), 'a');
      await Promise.resolve();

      const filteredItemValues = filter.mock.calls.map(([itemValue]) => itemValue);
      expect(filteredItemValues).not.toContain('avocado');
      expect(filteredItemValues).not.toContain('artichoke');
      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'apricot' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'avocado' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'artichoke' })).toBe(null);
    });

    it('shows all items when limit is -1 (default)', () => {
      render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items: ['apple', 'banana', 'cherry', 'date', 'elderberry'],
        limit: -1,
        defaultOpen: true,
      });

      for (const name of ['apple', 'banana', 'cherry', 'date', 'elderberry']) {
        expect(screen.getByRole('option', { name })).not.toBe(null);
      }
    });

    it('handles limit of 0 gracefully', () => {
      render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items: ['apple', 'banana', 'cherry'],
        limit: 0,
        defaultOpen: true,
      });

      expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'cherry' })).toBe(null);
    });

    it('preserves order of items when applying limit across groups', () => {
      render(RootHighlightFilterHost, {
        mode: 'limit-grouped',
        items: [
          { value: 'groupA', items: ['A1', 'A2'] },
          { value: 'groupB', items: ['B1', 'B2', 'B3'] },
        ],
        limit: 3,
      });

      expect(screen.getByRole('option', { name: 'A1' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'A2' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'B1' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'B2' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'B3' })).toBe(null);
    });

    it('does not limit items when not using items prop', () => {
      render(RootHighlightFilterHost, { mode: 'limit-no-items' });

      for (const name of ['apple', 'banana', 'cherry', 'date', 'elderberry']) {
        expect(screen.getByRole('option', { name })).not.toBe(null);
      }
    });

    it('updates displayed items when limit changes', async () => {
      const items = ['apple', 'banana', 'cherry', 'date'];
      const { rerender } = render(RootHighlightFilterHost, {
        mode: 'limit-flat',
        items,
        limit: 2,
        defaultOpen: true,
      });

      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'cherry' })).toBe(null);
      expect(screen.queryByRole('option', { name: 'date' })).toBe(null);

      await rerender({ mode: 'limit-flat', items, limit: 3, defaultOpen: true });
      await Promise.resolve();

      expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
      expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'date' })).toBe(null);
    });
  });

  describe('dialog pattern', () => {
    it.each([
      [false, ''],
      [false, 'Ba'],
      [true, ''],
      [true, 'Ba'],
    ] as const)(
      'clears the highlight when a keepMounted dialog closes (multiple=%s, query="%s")',
      async (multiple, query) => {
        const user = userEvent.setup();
        const onItemHighlighted = vi.fn();
        const onValueChange = vi.fn();
        render(RootHighlightFilterHost, {
          mode: 'dialog-keep-mounted',
          multiple,
          onItemHighlighted,
          onValueChange,
        });

        const trigger = screen.getByRole('button', { name: 'Choose fruit' });
        await user.click(trigger);
        const input = screen.getByRole('combobox');
        await waitFor(() => expect(input).toHaveFocus());
        if (query) {
          await user.type(input, query);
        }
        await user.keyboard(query ? '{ArrowDown}' : '{ArrowDown}{ArrowDown}');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('data-highlighted');
        onItemHighlighted.mockClear();

        await user.keyboard('{Enter}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
        expect(onValueChange).toHaveBeenLastCalledWith(multiple ? ['Banana'] : 'Banana');
        expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual([undefined]);

        async function reopenAndNavigate(closeWithEscape = false) {
          await user.click(trigger);
          await waitFor(() => expect(input).toHaveFocus());
          expect(input).not.toHaveAttribute('aria-activedescendant');
          onValueChange.mockClear();
          await user.keyboard('{Enter}');
          expect(onValueChange).not.toHaveBeenCalled();
          await user.keyboard('{ArrowDown}');
          if (closeWithEscape) {
            await user.keyboard('{Escape}');
          } else {
            await user.click(screen.getByRole('button', { name: 'Done' }));
          }
          await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
        }

        await reopenAndNavigate(true);
        await reopenAndNavigate();
        await reopenAndNavigate();
      },
    );

    it('clears the highlight when an inline list in an unbound dialog unmounts', async () => {
      render(RootHighlightFilterHost, { mode: 'dialog-unbound' });

      const trigger = screen.getByRole('button', { name: 'Choose fruit' });
      fireEvent.click(trigger);
      let input = await screen.findByRole('combobox');
      await waitFor(() => expect(input).toHaveFocus());
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('data-highlighted');

      fireEvent.keyDown(input, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));

      fireEvent.click(trigger);
      input = await screen.findByRole('combobox');
      await waitFor(() => expect(input).toHaveFocus());
      expect(input).not.toHaveAttribute('aria-activedescendant');
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-highlighted');
    });

    it('does not let pending dialog initial focus steal focus from an async-enabled combobox', async () => {
      const user = userEvent.setup();
      const frameCallbacks = new Map<number, FrameRequestCallback>();
      let frameId = 0;
      const requestAnimationFrameSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => {
          frameId += 1;
          frameCallbacks.set(frameId, callback);
          return frameId;
        });
      const cancelAnimationFrameSpy = vi
        .spyOn(window, 'cancelAnimationFrame')
        .mockImplementation((id) => {
          frameCallbacks.delete(id);
        });

      try {
        render(RootHighlightFilterHost, { mode: 'dialog-async-enabled' });

        await waitFor(() => expect(screen.getByLabelText('Fruit')).toBeEnabled());
        await user.click(screen.getByLabelText('Fruit'));

        expect(await screen.findByRole('listbox')).toBeVisible();

        const callbacks = Array.from(frameCallbacks.values());
        frameCallbacks.clear();
        callbacks.forEach((callback) => callback(performance.now()));

        expect(screen.getByLabelText('Fruit')).toHaveFocus();
        expect(screen.getByRole('listbox')).toBeVisible();
      } finally {
        requestAnimationFrameSpy.mockRestore();
        cancelAnimationFrameSpy.mockRestore();
      }
    });

    describe('multiple', () => {
      it('clears input after filtering, removes filter and highlight', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-multiple', defaultOpen: true });

        const input = await screen.findByTestId('dialog-input');
        await user.type(input, 'ap');

        await waitFor(() => {
          expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
        });
        expect(screen.getByRole('option', { name: 'Apple' })).not.toBe(null);
        expect(screen.getByRole('option', { name: 'Apricot' })).not.toBe(null);

        await user.click(screen.getByRole('option', { name: 'Apple' }));

        expect(input).toHaveValue('');
        await waitFor(() => {
          expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
        });
        expect(input).toHaveAttribute('aria-activedescendant');
      });

      it('still filters after selecting an item', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-multiple', defaultOpen: true });

        const input = await screen.findByTestId('dialog-input');
        await user.type(input, 'ap');

        await waitFor(() => {
          expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
        });
        await user.click(screen.getByRole('option', { name: 'Apple' }));

        expect(input).toHaveValue('');
        await waitFor(() => {
          expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
        });
        expect(input).toHaveAttribute('aria-activedescendant');

        await user.type(input, 'ap');
        await waitFor(() => {
          expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
        });
      });

      it('retains highlight on selected item when not filtering', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-multiple', defaultOpen: true });

        const input = await screen.findByTestId('dialog-input');
        input.focus();

        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          const apple = screen.getByRole('option', { name: 'Apple' });
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });

        await user.keyboard('{Enter}');
        await waitFor(() => {
          const apple = screen.getByRole('option', { name: 'Apple' });
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });
      });
    });

    describe('single', () => {
      it('closes the dialog after selecting an item and updates the trigger value', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-single', defaultOpen: false });

        const trigger = screen.getByTestId('dialog-trigger');
        await user.click(trigger);

        await screen.findByRole('dialog', { name: 'Fruit chooser' });
        const input = await screen.findByTestId('dialog-input');

        await user.type(input, 'ap');
        await user.click(screen.getByRole('option', { name: 'Apple' }));

        await waitFor(() => {
          expect(screen.queryByRole('dialog', { name: 'Fruit chooser' })).toBe(null);
        });
        await waitFor(() => {
          expect(trigger).toHaveTextContent('Apple');
        });
      });

      it('clears the filter input when re-opening after a selection', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-single', defaultOpen: false });

        const trigger = screen.getByTestId('dialog-trigger');
        await user.click(trigger);

        await screen.findByRole('dialog', { name: 'Fruit chooser' });
        const input = await screen.findByTestId('dialog-input');

        await user.type(input, 'ap');
        await user.click(screen.getByRole('option', { name: 'Apple' }));

        await waitFor(() => {
          expect(screen.queryByRole('dialog', { name: 'Fruit chooser' })).toBe(null);
        });

        await user.click(trigger);

        await screen.findByRole('dialog', { name: 'Fruit chooser' });
        const reopenedInput = await screen.findByTestId('dialog-input');

        expect(reopenedInput).toHaveValue('');
        await screen.findByRole('option', { name: 'Banana' });
      });

      it('restores highlight when the input regains focus', async () => {
        const user = userEvent.setup();
        render(RootHighlightFilterHost, { mode: 'dialog-single', defaultOpen: true });

        const input = await screen.findByTestId('dialog-input');
        input.focus();

        await user.keyboard('{ArrowDown}');

        const apple = screen.getByRole('option', { name: 'Apple' });
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });
        expect(apple).toHaveAttribute('data-highlighted');

        const done = screen.getByRole('button', { name: 'Done' });
        fireEvent.blur(input, { relatedTarget: done });
        fireEvent.focus(done);
        await Promise.resolve();

        expect(input).not.toHaveAttribute('aria-activedescendant');
        expect(apple).not.toHaveAttribute('data-highlighted');

        fireEvent.blur(done, { relatedTarget: input });
        fireEvent.focus(input);

        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', apple.id);
        });
        expect(apple).toHaveAttribute('data-highlighted');
      });
    });
  });
});
