import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../combobox/index.js';
import { renderAndHydrate } from './hydrate.js';
import Tier5BHost from './__fixtures__/Tier5BHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Tier 5B: Select, Combobox, Autocomplete', () => {
  describe('Select', () => {
    it('displays initial label, opens listbox, selects an option, and updates hidden form input', async () => {
      const { container } = render(Tier5BHost, { mode: 'select-single' });

      const trigger = screen.getByTestId('select-trigger');
      expect(screen.getByTestId('select-value').textContent).toBe('Apple');
      const hiddenInput = container.querySelector('input[name="fruit"]') as HTMLInputElement;
      expect(hiddenInput.value).toBe('apple');

      const user = userEvent.setup();
      await user.click(trigger);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      const banana = screen.getByTestId('opt-banana');
      await user.click(banana);

      expect(screen.getByTestId('select-bound').textContent).toBe('banana');
      expect(screen.getByTestId('select-value').textContent).toBe('Banana');
      expect(hiddenInput.value).toBe('banana');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('supports multiple selection with immutable array reassignment without closing popup', async () => {
      render(Tier5BHost, { mode: 'select-multiple' });

      const user = userEvent.setup();
      await user.click(screen.getByTestId('ms-trigger'));
      await user.click(screen.getByTestId('ms-banana'));
      expect(screen.getByTestId('ms-bound').textContent).toBe('apple,banana');
      // Popup stays open in multiple mode
      expect(screen.getByTestId('ms-apple')).toBeTruthy();

      // Clicking selected item deselects it
      await user.click(screen.getByTestId('ms-apple'));
      expect(screen.getByTestId('ms-bound').textContent).toBe('banana');
    });
  });

  describe('Combobox', () => {
    it('filters items via {#snippet item}, shows Empty, selects via Enter, and clears via Clear', async () => {
      render(Tier5BHost, { mode: 'combobox-single' });

      const input = screen.getByTestId('cb-input') as HTMLInputElement;
      await fireEvent.click(input);
      expect(screen.getByTestId('cb-item-apple')).toBeTruthy();

      await fireEvent.input(input, { target: { value: 'che' } });
      expect(screen.queryByTestId('cb-item-apple')).toBeNull();
      expect(screen.getByTestId('cb-item-cherry')).toBeTruthy();

      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      await fireEvent.keyDown(input, { key: 'Enter' });

      expect(screen.getByTestId('cb-bound').textContent).toBe('Cherry');
      expect(input.value).toBe('Cherry');

      await fireEvent.click(screen.getByTestId('cb-clear'));
      expect(screen.getByTestId('cb-bound').textContent).toBe('none');
      expect(input.value).toBe('');

      await fireEvent.input(input, { target: { value: 'zzz' } });
      expect(screen.getByTestId('cb-empty')).toBeTruthy();
    });

    it('supports multiple mode with Chips, ChipRemove, and Backspace removal', async () => {
      render(Tier5BHost, { mode: 'combobox-multiple' });

      const input = screen.getByTestId('cbm-input') as HTMLInputElement;
      await fireEvent.click(input);
      await fireEvent.click(screen.getByTestId('cbm-item-banana'));
      expect(screen.getByTestId('cbm-bound').textContent).toBe('Apple,Banana');

      await fireEvent.click(screen.getByTestId('chip-rm-apple'));
      expect(screen.getByTestId('cbm-bound').textContent).toBe('Banana');

      await fireEvent.keyDown(input, { key: 'Backspace' });
      expect(screen.getByTestId('cbm-bound').textContent).toBe('');
    });

    it('Combobox.createItems lazily maps object collections to primitive values and labels', () => {
      const users = [
        { id: 1, name: 'Ada Lovelace' },
        { id: 2, name: 'Alan Turing' },
      ];
      const collection = Combobox.createItems(users, {
        getValue: (u) => u.id,
        getLabel: (u) => u.name,
      });
      expect(collection.value(users[0]!)).toBe(1);
      expect(collection.label(2, Object.is)).toBe('Alan Turing');
      expect(collection.hasValue(1, Object.is)).toBe(true);
      expect(collection.hasValue(99, Object.is)).toBe(false);
    });
  });

  describe('Autocomplete', () => {
    it('allows free-text input, filters suggestions, and fills input when selecting an option', async () => {
      render(Tier5BHost, { mode: 'autocomplete' });

      const input = screen.getByTestId('ac-input') as HTMLInputElement;
      await fireEvent.input(input, { target: { value: 'Custom query' } });
      expect(screen.getByTestId('ac-bound').textContent).toBe('Custom query');
      expect(screen.getByTestId('ac-empty')).toBeTruthy();

      await fireEvent.input(input, { target: { value: 'play' } });
      await fireEvent.click(screen.getByTestId('ac-item-playwright'));
      expect(screen.getByTestId('ac-bound').textContent).toBe('Playwright');
      expect(input.value).toBe('Playwright');

      await fireEvent.click(screen.getByTestId('ac-clear'));
      expect(screen.getByTestId('ac-bound').textContent).toBe('');
    });
  });

  it('hydrates all Tier 5B components cleanly from SSR without warnings', async () => {
    for (const mode of [
      'select-single',
      'select-multiple',
      'combobox-single',
      'combobox-multiple',
      'autocomplete',
    ] as const) {
      const result = await renderAndHydrate({
        component: Tier5BHost,
        props: { mode },
      });
      result.cleanup();
    }
  });
});
