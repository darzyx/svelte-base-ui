import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { renderAndHydrate } from '../../test/hydrate.js';
import type { MenuFilterProviderChangeEventDetails } from '../index.js';
import MenuFilterRootPart2Host from '../__fixtures__/MenuFilterRootPart2Host.svelte';
import MenuFilterRootSsrEmptyHost from '../__fixtures__/MenuFilterRootSsrEmptyHost.svelte';

// Mainline tests assert the non-WebKit path; MenuFilterRoot.webkit.test.ts covers its compatibility state.
vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return {
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, webkit: false },
      screenReader: { ...actual.platform.screenReader, voiceOver: false },
    },
  };
});

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider> (interactions)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('keyboard navigation', () => {
    it('does not rerender unaffected items when the highlight moves', async () => {
      const user = userEvent.setup();
      const firstRender = vi.fn();
      const secondRender = vi.fn();

      render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'no-rerender-unaffected',
          onFirstHighlightChange: firstRender,
          onSecondHighlightChange: secondRender,
        },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.click(input);
      firstRender.mockClear();
      secondRender.mockClear();

      await user.keyboard('[ArrowDown]');

      expect(firstRender).toHaveBeenCalled();
      expect(secondRender).not.toHaveBeenCalled();
    });

    async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>) {
      const trigger = screen.getByRole('button', { name: 'Actions' });
      trigger.focus();
      await user.keyboard('[Enter]');
      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      return input;
    }

    it('walks the list with the arrow keys and releases the highlight at the end', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'kb-nav-menu' } });
      const input = await openWithKeyboard(user);

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveAttribute(
          'data-highlighted',
        );
      });
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );

      await user.keyboard('[ArrowDown][ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveAttribute(
          'data-highlighted',
        );
      });
    });

    it('starts navigation from the top again after closing and reopening', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'kb-nav-menu' } });
      await openWithKeyboard(user);

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('menu')).toBe(null);
      });

      const reopenedInput = await openWithKeyboard(user);
      expect(reopenedInput).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveAttribute(
          'data-highlighted',
        );
      });
      expect(screen.getByRole('menuitem', { name: 'Duplicate' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('keeps the highlight index in step with the highlighted item after the input is refocused', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'kb-nav-menu' } });
      const input = await openWithKeyboard(user);

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      input.blur();
      input.focus();

      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Duplicate' }).id,
      );

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
          'data-highlighted',
        );
      });
    });

    it('resets the highlight when the query changes and rebuilds it from the first match', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'kb-nav-menu' } });
      const input = await openWithKeyboard(user);

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.type(input, 'e');
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-activedescendant');
      });

      await user.keyboard('[ArrowDown]');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveAttribute(
          'data-highlighted',
        );
      });
    });
  });

  describe('typeahead', () => {
    it('does not move the highlight while typing into the input', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'typeahead-menu' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('d');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      });
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });
  });

  it('keeps component-rendered item text after the item is filtered out', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'component-rendered-text' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });

    await user.type(input, 'del');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
    });

    fireEvent.input(input, { target: { value: 'ren' } });

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });
  });

  it('preserves input focus on item presses', async () => {
    render(MenuFilterRootPart2Host, { props: { scenario: 'preserve-focus-mousedown' } });

    const item = screen.getByRole('menuitem', { name: 'Rename' });
    const itemMouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

    item.dispatchEvent(itemMouseDown);

    expect(itemMouseDown.defaultPrevented).toBe(true);
  });

  it('returns focus to the input with the RTL submenu close key', async () => {
    render(MenuFilterRootPart2Host, { props: { scenario: 'rtl-close-aux' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    const auxiliaryAction = screen.getByRole('button', { name: 'Auxiliary action' });
    auxiliaryAction.focus();

    fireEvent.keyDown(auxiliaryAction, { key: 'ArrowRight' });

    expect(input).toHaveFocus();
  });

  it('releases the highlight when the query is cleared', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(MenuFilterRootPart2Host, { props: { scenario: 'release-on-clear', onClick } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await user.type(input, 'ban');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Apple' })).toBe(null);
    });

    await user.keyboard('[ArrowDown]');
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('menuitem', { name: 'Banana' }).id,
    );

    await user.click(screen.getByLabelText('Clear filter'));

    await waitFor(() => {
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });
    await user.keyboard('[Enter]');
    expect(onClick).toHaveBeenCalledTimes(0);
  });

  it('keeps the query when the popup-close reset is canceled', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'keep-query-cancel-close' } });

    await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'ren');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
    });

    const toggle = screen.getByRole('button', { name: 'toggle' });
    toggle.click();
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBe(null);
    });

    toggle.click();

    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    expect(input).toHaveValue('ren');
    await waitFor(() => {
      expect(input).toHaveFocus();
    });
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
    });
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  it('renders Empty when no items are registered at all', async () => {
    render(MenuFilterRootPart2Host, { props: { scenario: 'empty-no-items' } });

    await waitFor(() => {
      expect(screen.getByText('No actions found')).toBeInTheDocument();
    });
  });

  it('keeps a group with no registered items visible while filtering', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'empty-group' } });

    await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'ren');

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });
    expect(screen.getByText('Empty section')).toBeVisible();
  });

  it('preserves modifiers when the input activates a link item', async () => {
    const user = userEvent.setup();
    const onLinkClick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(MenuFilterRootPart2Host, { props: { scenario: 'link-modifiers', onLinkClick } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });
    await user.keyboard('[ArrowDown]{Control>}[Enter]{/Control}');

    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onLinkClick.mock.calls[0]?.[0]).toHaveProperty('ctrlKey', true);
  });

  it('leaves modified editing keys to the input while an item is highlighted', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'modified-editing-keys' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('[ArrowDown]');
    const rename = screen.getByRole('menuitem', { name: 'Rename' });
    await waitFor(() => {
      expect(input).toHaveAttribute('aria-activedescendant', rename.id);
    });

    expect(await fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true })).toBe(true);
    expect(input).toHaveAttribute('aria-activedescendant', rename.id);

    expect(await fireEvent.keyDown(input, { key: 'ArrowLeft', shiftKey: true })).toBe(true);
    expect(await fireEvent.keyDown(input, { key: 'ArrowRight', altKey: true })).toBe(true);
    expect(await fireEvent.keyDown(input, { key: 'Home', metaKey: true })).toBe(true);
    expect(await fireEvent.keyDown(input, { key: 'End', shiftKey: true })).toBe(true);
    expect(input).toHaveAttribute('aria-activedescendant', rename.id);
  });

  it('does not open a highlighted submenu with a modified cross-axis key from the input', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'modified-cross-axis-submenu' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    await user.keyboard('[ArrowDown]');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveAttribute('data-highlighted');
    });

    fireEvent.keyDown(input, { key: 'ArrowRight', metaKey: true });
    expect(screen.queryByTestId('submenu-list')).toBe(null);

    await user.keyboard('[ArrowRight]');
    await screen.findByTestId('submenu-list');
  });

  it('calls onOpenChangeComplete when the menu opens and closes', async () => {
    const user = userEvent.setup();
    const onOpenChangeComplete = vi.fn();
    render(MenuFilterRootPart2Host, {
      props: { scenario: 'open-change-complete', onOpenChangeComplete },
    });

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await waitFor(() => {
      expect(onOpenChangeComplete).toHaveBeenCalledWith(true);
    });

    await user.keyboard('[Escape]');
    await waitFor(() => {
      expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
    });
  });

  it('does not seed a highlight when the trigger regains focus while open', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'trigger-regain-focus' } });

    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    trigger.focus();

    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(trigger).not.toHaveAttribute('aria-activedescendant');
    expect(screen.getByRole('menuitem', { name: 'Rename' })).not.toHaveAttribute(
      'data-highlighted',
    );
  });

  it('renders the trigger as often as a plain menu on mount', async () => {
    let plainPasses = 0;
    let filterPasses = 0;

    render(MenuFilterRootPart2Host, {
      props: {
        scenario: 'trigger-mount-passes',
        onPlainTriggerMount: () => {
          plainPasses += 1;
        },
        onFilterTriggerMount: () => {
          filterPasses += 1;
        },
      },
    });

    expect(screen.getByRole('button', { name: 'Filterable' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    expect(filterPasses).toBe(plainPasses);
  });

  it('uses the id passed to Menu.Input', async () => {
    render(MenuFilterRootPart2Host, { props: { scenario: 'input-custom-id' } });

    expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveAttribute(
      'id',
      'action-filter',
    );
  });

  it('prefers the label prop over rendered text for matching', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'label-prop-over-text' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await user.type(input, 'app');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Banana' })).toBe(null);
    });
    expect(screen.getByRole('menuitem', { name: 'Fruit one' })).toBeVisible();

    await user.clear(input);
    await user.type(input, 'fruit');
    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Fruit one' })).toBe(null);
    });
  });

  it('removes Empty once the query matches again', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'remove-empty-again' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    expect(screen.queryByText('No actions found')).toBe(null);

    await user.type(input, 'zzz');
    await waitFor(() => {
      expect(screen.getByText('No actions found')).toBeInTheDocument();
    });

    await user.clear(input);
    await user.type(input, 'ren');
    await waitFor(() => {
      expect(screen.queryByText('No actions found')).toBe(null);
    });
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  describe('server-side rendering', () => {
    it('shows the empty state after hydration when no items are rendered', async () => {
      const result = await renderAndHydrate({
        component: MenuFilterRootSsrEmptyHost,
      });
      try {
        expect(result.ssrHtml).not.toContain('No actions found');
        await waitFor(() => {
          expect(screen.getByTestId('empty')).toHaveTextContent('No actions found');
        });
      } finally {
        result.cleanup();
      }
    });
  });

  it('does not set aria-selected on highlighted items outside WebKit', async () => {
    const user = userEvent.setup();
    render(MenuFilterRootPart2Host, { props: { scenario: 'non-webkit-aria-selected' } });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await waitFor(() => {
      expect(input).toHaveFocus();
    });
    await user.keyboard('[ArrowDown]');

    const item = screen.getByRole('menuitem', { name: 'Rename' });
    await waitFor(() => {
      expect(item).toHaveAttribute('data-highlighted');
    });
    expect(item).not.toHaveAttribute('aria-selected');
  });

  describe('prop: filter', () => {
    it('applies a custom filter to item text', async () => {
      const user = userEvent.setup();
      const filter = vi.fn((text: string, query: string) => text.toLowerCase().startsWith(query));
      render(MenuFilterRootPart2Host, { props: { scenario: 'custom-filter', filter } });

      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'de');

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
      });
      expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      expect(filter).toHaveBeenCalledWith('Delete', 'de');
      expect(filter).toHaveBeenCalledWith('Rename', 'de');
      expect(filter.mock.calls.every((args) => args.length === 2)).toBe(true);
    });

    it('keeps every item visible when filtering is turned off with null', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'custom-filter', filter: null } });

      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'zzz');

      expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });
  });

  describe('canceling changes', () => {
    it('stays closed when onOpenChange is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'cancel-open' } });

      await user.click(screen.getByRole('button', { name: 'Actions' }));

      expect(screen.queryByRole('menu')).toBe(null);
    });

    it('leaves a checkbox item unchecked when onCheckedChange is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'cancel-checkbox' } });

      const item = screen.getByRole('menuitemcheckbox', { name: 'Show hidden' });
      await user.click(item);

      expect(item).toHaveAttribute('aria-checked', 'false');
    });

    it('tracks a controlled checkbox item', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'controlled-checkbox' } });

      const item = screen.getByRole('menuitemcheckbox', { name: 'Show hidden' });
      expect(item).toHaveAttribute('aria-checked', 'false');

      await user.click(item);

      await waitFor(() => {
        expect(item).toHaveAttribute('aria-checked', 'true');
      });
    });
  });

  it('never mounts the Empty children while items match', async () => {
    const user = userEvent.setup();
    const onEmptyMount = vi.fn();
    render(MenuFilterRootPart2Host, {
      props: { scenario: 'empty-never-mounts', onEmptyMount },
    });

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await screen.findByRole('menuitem', { name: 'Rename' });

    expect(onEmptyMount).not.toHaveBeenCalled();
    expect(screen.queryByText('No results')).toBe(null);
  });

  describe('IME composition', () => {
    it('filters on the committed text, not the composition in progress', async () => {
      const onValueChange = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: { scenario: 'ime-composition', onValueChange },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      fireEvent.compositionStart(input);
      fireEvent.input(input, { target: { value: 'にほ' } });

      expect(input).toHaveValue('にほ');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      expect(screen.queryByText('No actions found.')).toBe(null);

      fireEvent.input(input, { target: { value: '日本' } });
      fireEvent.compositionEnd(input);

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe('日本');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      });
      expect(screen.getByRole('menuitem', { name: '日本語' })).toBeVisible();
    });
  });

  describe('input value change reasons', () => {
    it('reports input-change while typing', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'reason-menu',
          onValueChange: (val: string, details: MenuFilterProviderChangeEventDetails) =>
            onValueChange(val, details.reason),
        },
      });

      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'r');

      expect(onValueChange).toHaveBeenCalledWith('r', 'input-change');
    });

    it('reports input-clear when the field is emptied', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'reason-menu',
          onValueChange: (val: string, details: MenuFilterProviderChangeEventDetails) =>
            onValueChange(val, details.reason),
        },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'r');
      await user.clear(input);

      expect(onValueChange).toHaveBeenLastCalledWith('', 'input-clear');
    });

    it('reports clear-press when the clear button is used', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'reason-menu',
          onValueChange: (val: string, details: MenuFilterProviderChangeEventDetails) =>
            onValueChange(val, details.reason),
        },
      });

      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'r');
      await user.click(screen.getByLabelText('Clear filter'));

      expect(onValueChange).toHaveBeenLastCalledWith('', 'clear-press');
    });

    it('reports popup-close when a controlled close discards the query', async () => {
      const onValueChange = vi.fn();
      const view = render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'controlled-open-reason',
          controlledOpen: true,
          onValueChange: (val: string, details: MenuFilterProviderChangeEventDetails) =>
            onValueChange(val, details.reason),
        },
      });

      await view.rerender({
        scenario: 'controlled-open-reason',
        controlledOpen: false,
        onValueChange: (val: string, details: MenuFilterProviderChangeEventDetails) =>
            onValueChange(val, details.reason),
      });

      expect(onValueChange).toHaveBeenCalledWith('', 'popup-close');
    });
  });

  describe('accessible names', () => {
    it('does not point the popup or list at a trigger that never rendered', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'no-trigger-rendered' } });

      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
      expect(screen.getByRole('menu')).not.toHaveAttribute('aria-labelledby');
    });

    it('labels the list with the trigger when no label is given', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'label-list-with-trigger' } });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      expect(screen.getByRole('menu')).toHaveAttribute('aria-labelledby', trigger.id);
    });

    it('keeps a list label supplied through a render element', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'list-render-label' } });

      const list = screen.getByRole('menu');
      expect(list).toHaveAttribute('aria-label', 'Commands');
      expect(list).not.toHaveAttribute('aria-labelledby');
    });

    it('omits aria-controls when the list renders with an explicitly empty id', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'list-empty-id' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).not.toHaveAttribute('aria-controls');
      });
      expect(screen.getByRole('menu').id).toBe('');
    });

    it('omits the list label when the trigger renders with an explicitly empty id', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'trigger-empty-id' } });

      const list = screen.getByRole('menu');
      await waitFor(() => {
        expect(list).not.toHaveAttribute('aria-labelledby');
      });
      expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
    });
  });

  describe('handle', () => {
    it('opens from a trigger rendered outside the root', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'handle-outside-trigger' } });

      expect(screen.queryByRole('menu')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Actions' }));

      await waitFor(() => {
        expect(screen.getByRole('menu')).not.toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveFocus();
      });
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });

    it('does not highlight an item when another detached trigger receives focus', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: { scenario: 'handle-two-triggers', onItemHighlighted },
      });

      await user.click(screen.getByRole('button', { name: 'First trigger' }));
      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      onItemHighlighted.mockClear();

      screen.getByRole('button', { name: 'Second trigger' }).focus();

      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(screen.getByRole('menuitem', { name: 'Rename' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(onItemHighlighted).not.toHaveBeenCalled();
    });
  });

  describe('consumer props', () => {
    it('runs a consumer handler once per interaction on each composed part', async () => {
      const user = userEvent.setup();
      const onTriggerClick = vi.fn();
      const onInputKeyDown = vi.fn();
      const onPopupKeyDown = vi.fn();

      render(MenuFilterRootPart2Host, {
        props: {
          scenario: 'consumer-handlers-once',
          onTriggerClick,
          onInputKeyDown,
          onPopupKeyDown,
        },
      });

      await user.click(screen.getByRole('button', { name: 'Actions' }));
      expect(onTriggerClick).toHaveBeenCalledTimes(1);

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      fireEvent.keyDown(input, { key: 'r' });

      expect(onInputKeyDown).toHaveBeenCalledTimes(1);
      expect(onPopupKeyDown).toHaveBeenCalledTimes(0);

      fireEvent.keyDown(input, { key: 'Escape' });
      expect(onPopupKeyDown).toHaveBeenCalledTimes(1);
    });

    it('lets a consumer key handler on the input opt out of list navigation and activation', async () => {
      const onPress = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: { scenario: 'consumer-opt-out-key', onPress },
      });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Rename' }).id,
        );
      });

      fireEvent.keyDown(input, { key: 'ArrowUp' });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );
      expect(onPress).not.toHaveBeenCalled();
    });
  });

  describe('focus ownership inside the popup', () => {
    it('leaves focus on another control in the popup when the pointer moves', async () => {
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-aux-pointer-move' } });

      const auxiliary = screen.getByRole('button', { name: 'Auxiliary action' });
      auxiliary.focus();

      fireEvent.mouseMove(screen.getByTestId('popup'));

      expect(auxiliary).toHaveFocus();
    });

    it('returns focus to the parent input when the pointer moves back over the parent popup', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-return-parent-popup' } });

      const rootInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await user.hover(submenuTrigger);
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitSingleFrame();
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveAttribute('data-highlighted');
      });
      await user.click(submenuInput);
      expect(submenuInput).toHaveFocus();

      fireEvent.mouseMove(submenuTrigger);

      expect(rootInput).toHaveFocus();
      await waitFor(() => {
        expect(rootInput).toHaveAttribute('data-highlighted');
      });
      expect(submenuInput).not.toHaveAttribute('data-highlighted');
      expect(submenuInput).toBeVisible();
    });

    it('restores the parent input highlight when the pointer returns from a plain submenu', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-restore-plain-submenu' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      const trigger = screen.getByRole('menuitem', { name: 'Share' });
      await user.hover(trigger);
      const item = await screen.findByRole('menuitem', { name: 'Email' });
      fireEvent.mouseMove(item);
      expect(item).toHaveFocus();
      await waitFor(() => {
        expect(input).not.toHaveAttribute('data-highlighted');
      });

      fireEvent.mouseOver(trigger);
      expect(input).toHaveFocus();
      await waitFor(() => {
        expect(input).toHaveAttribute('data-highlighted');
      });
    });

    it('returns focus to the parent input once a pointer-opened submenu unmounts', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-return-unmount-submenu' } });

      await user.hover(screen.getByRole('menuitem', { name: 'Move to folder' }));
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      fireEvent.mouseMove(submenuInput);
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      await user.hover(screen.getByRole('menuitem', { name: 'Rename' }));
      await waitFor(() => {
        expect(submenuInput).not.toBeInTheDocument();
      });

      const rootInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(rootInput).toHaveFocus();
      });
      await waitFor(() => {
        expect(rootInput).toHaveAttribute('data-highlighted');
      });
    });

    it('opens a hovered submenu without moving focus until the pointer enters it', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-hover-submenu-wait' } });

      const rootInput = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(rootInput).toHaveFocus();
      });

      const submenuTrigger = screen.getByRole('menuitem', { name: 'Move to folder' });
      await user.hover(submenuTrigger);
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter folders' });
      await waitSingleFrame();
      expect(rootInput).toHaveFocus();
      expect(rootInput).toHaveAttribute('data-highlighted');

      fireEvent.mouseMove(screen.getByTestId('submenu-popup'));
      expect(submenuInput).toHaveFocus();
      await waitFor(() => {
        expect(submenuInput).toHaveAttribute('data-highlighted');
      });
    });

    it('moves focus back to the parent input while the pointer moves between submenu triggers', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'focus-sibling-submenus' } });
      const rootInput = screen.getByRole('searchbox', { name: 'Filter actions' });

      await user.hover(screen.getByRole('menuitem', { name: 'Move to folder' }));
      const firstInput = await screen.findByRole('searchbox', { name: 'Filter Move to folder' });
      fireEvent.mouseMove(firstInput);
      await waitFor(() => {
        expect(firstInput).toHaveFocus();
      });

      await user.hover(screen.getByRole('menuitem', { name: 'Share' }));
      await waitFor(() => {
        expect(rootInput).toHaveFocus();
      });
      const secondInput = await screen.findByRole('searchbox', { name: 'Filter Share' });
      await waitSingleFrame();
      expect(rootInput).toHaveFocus();

      fireEvent.mouseMove(secondInput);
      expect(secondInput).toHaveFocus();
    });
  });

  describe('leaving the menu', () => {
    it('closes on Escape even with a query typed', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'query-menu' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      fireEvent.input(input, { target: { value: 'ren' } });
      expect(input).toHaveValue('ren');
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('[Escape]');

      await waitFor(() => {
        expect(screen.queryByRole('menu')).toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
      });
    });

    it('closes and returns focus to the trigger on Shift+Tab from the input', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'query-menu' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab({ shift: true });

      await waitFor(() => {
        expect(screen.queryByRole('menu')).toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
      });
    });

    it('keeps input focus when a Shift+Tab close is canceled', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'shift-tab-cancel' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.tab({ shift: true });

      expect(input).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      await user.type(input, 'r');
      expect(input).toHaveValue('r');
    });
  });

  describe('prop: keepMounted', () => {
    it('resets the query and highlight across a close and reopen', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'keep-mounted' } });

      const trigger = screen.getByRole('button', { name: 'Actions' });
      await user.click(trigger);

      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'ren');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
      });

      await user.keyboard('[ArrowDown]');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );

      await user.keyboard('[Escape]');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('searchbox', { name: 'Filter actions' })).toHaveValue('');
      });
      expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
      expect(screen.getByRole('searchbox', { name: 'Filter actions' })).not.toHaveAttribute(
        'aria-activedescendant',
      );
    });
  });

  describe('with a Viewport', () => {
    it('keeps real focus on the input while the cursor moves through the list', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'with-viewport' } });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('[ArrowDown]');

      expect(input).toHaveFocus();
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Rename' }).id,
      );
    });
  });

  describe('prop: autoHighlight', () => {
    it('clears a pointer highlight on pointer leave by default', async () => {
      const user = userEvent.setup();
      render(MenuFilterRootPart2Host, { props: { scenario: 'pointer-leave-default' } });

      const item = screen.getByRole('menuitem', { name: 'Rename' });
      await user.hover(item);
      await waitFor(() => {
        expect(item).toHaveAttribute('data-highlighted');
      });

      await user.unhover(item);

      await waitFor(() => {
        expect(item).not.toHaveAttribute('data-highlighted');
      });
    });
  });

  describe('prop: onItemHighlighted', () => {
    it.each(['vertical', 'horizontal'] as const)(
      'passes the keydown event to onItemHighlighted in a %s menu',
      async (orientation) => {
        const user = userEvent.setup();
        const onItemHighlighted = vi.fn();
        render(MenuFilterRootPart2Host, {
          props: { scenario: 'highlight-orientation', orientation, onItemHighlighted },
        });

        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        input.focus();
        await user.keyboard('[ArrowDown]');

        await waitFor(() => {
          expect(onItemHighlighted).toHaveBeenLastCalledWith(
            screen.getByRole('menuitem', { name: 'Rename' }),
            expect.anything(),
          );
        });
        const details = onItemHighlighted.mock.lastCall?.[1];
        expect(details.reason).toBe('keyboard');
        expect(details.event).toBeInstanceOf(KeyboardEvent);
        expect(details.event.key).toBe('ArrowDown');
      },
    );

    it('passes the keydown events when entering and leaving a filterable submenu', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: { scenario: 'submenu-highlight', onItemHighlighted },
      });

      screen.getByRole('searchbox', { name: 'Filter actions' }).focus();
      await user.keyboard('[ArrowDown][ArrowRight]');
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      const enterDetails = onItemHighlighted.mock.lastCall?.[1];
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe(undefined);
      expect(enterDetails.reason).toBe('keyboard');
      expect(enterDetails.event.key).toBe('ArrowRight');

      await user.keyboard('[ArrowLeft]');
      const trigger = screen.getByRole('menuitem', { name: 'Share' });
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(trigger, expect.anything());
      });

      const exitDetails = onItemHighlighted.mock.lastCall?.[1];
      expect(exitDetails.reason).toBe('keyboard');
      expect(exitDetails.event.key).toBe('ArrowLeft');
    });

    it('reports no keyboard reason when Enter opens a filterable submenu', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuFilterRootPart2Host, {
        props: { scenario: 'submenu-highlight', onItemHighlighted },
      });

      screen.getByRole('searchbox', { name: 'Filter actions' }).focus();
      await user.keyboard('[ArrowDown][Enter]');
      const submenuInput = await screen.findByRole('searchbox', { name: 'Filter sharing options' });
      await waitFor(() => {
        expect(submenuInput).toHaveFocus();
      });

      expect(onItemHighlighted.mock.lastCall?.[0]).toBe(undefined);
      expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe('none');
    });
  });
});

describe('filterable menu navigation regressions', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe.each([false, true])('with a filtered submenu: %s', (filterSubmenu) => {
    it.each([
      ['[ArrowRight]', '[ArrowLeft]'],
      ['[ArrowRight]', '{Shift>}[Tab]{/Shift}'],
      ['[Enter]', '[Escape]'],
    ])(
      'restores input focus after opening with %s and closing with %s',
      async (openKey, closeKey) => {
        const user = userEvent.setup();
        render(MenuFilterRootPart2Host, {
          props: { scenario: 'regression-submenu-restore', filterSubmenu },
        });
        const input = screen.getByRole('searchbox', { name: 'Filter actions' });
        await waitFor(() => expect(input).toHaveFocus());
        await user.keyboard(`[ArrowDown]${openKey}`);
        const child = filterSubmenu
          ? screen.getByRole('searchbox', { name: 'Filter child actions' })
          : screen.getByRole('menuitem', { name: 'Child action' });
        await waitFor(() => expect(child).toHaveFocus());
        await user.keyboard(closeKey);
        await waitFor(() =>
          expect(screen.queryByRole('menuitem', { name: 'Child action' })).toBe(null),
        );
        await waitFor(() => expect(input).toHaveFocus());
        await user.keyboard('ren');
        expect(input).toHaveValue('ren');
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      },
    );
  });

  it('does not repeat matching when navigating past hidden component labels', async () => {
    const user = userEvent.setup();
    const filter = vi.fn((text: string, query: string) => text.includes(query));
    render(MenuFilterRootPart2Host, {
      props: { scenario: 'regression-hidden-component-labels', filter },
    });

    const input = screen.getByRole('searchbox');
    await waitFor(() => expect(screen.getAllByRole('menuitem')).toHaveLength(2));
    await waitFor(() => expect(input).toHaveFocus());
    filter.mockClear();
    await user.keyboard('[ArrowDown]');
    expect(screen.getByRole('menuitem', { name: 'Match 1' })).toHaveAttribute('data-highlighted');
    expect(filter).not.toHaveBeenCalled();
  });
});
