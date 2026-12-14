import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import RootLifecycleHost from './__fixtures__/RootLifecycleHost.svelte';

function isElementOrAncestorInert(element: Element | null): boolean {
  let current: Element | null = element;
  while (current) {
    if (
      current.getAttribute('aria-hidden') === 'true' ||
      current.hasAttribute('inert') ||
      current.hasAttribute('data-base-ui-inert')
    ) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

describe('<Combobox.Root /> — lifecycle, SSR, composition & dismiss', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('exposes the orientation attribute rendered by Separator', () => {
    render(RootLifecycleHost, { mode: 'separator' });

    const separator = screen.getByRole('presentation');
    expect(separator).toHaveAttribute('data-orientation', 'vertical');
  });

  describe('IME composition', () => {
    it('does not select the highlighted item with an Enter that commits IME text', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(RootLifecycleHost, { mode: 'ime', onValueChange });

      const input = screen.getByTestId('input');
      input.focus();
      await user.keyboard('{ArrowDown}');
      const optionA = await screen.findByRole('option', { name: 'a' });
      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });

      fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, which: 229 });
      await Promise.resolve();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(optionA).toHaveAttribute('data-highlighted');
    });

    it('does not move the highlight with arrow keys that pick an IME candidate', async () => {
      const user = userEvent.setup();
      render(RootLifecycleHost, { mode: 'ime' });

      const input = screen.getByTestId('input');
      input.focus();
      await user.keyboard('{ArrowDown}');
      const optionA = await screen.findByRole('option', { name: 'a' });
      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });

      fireEvent.keyDown(input, { key: 'ArrowDown', keyCode: 229, which: 229 });
      await Promise.resolve();

      expect(optionA).toHaveAttribute('data-highlighted');
    });
  });

  describe('manual unmount lifecycle', () => {
    it('automatically unmounts with an actions ref and completes closing once', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      expect(onOpenChangeComplete).not.toHaveBeenCalled();
      await user.click(screen.getByRole('combobox'));
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      flushSync(() => actions!.unmount());
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('keeps the popup mounted until the unmount action completes closing', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      const { rerender } = render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: any) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      flushSync(() => actions!.unmount());
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      await rerender({
        mode: 'manual-unmount',
        open: true,
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });
      await screen.findByRole('listbox');
      await rerender({
        mode: 'manual-unmount',
        open: false,
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('clears the opt-out when a controlled reopen interrupts a pending unmount', async () => {
      const user = userEvent.setup();
      const onOpenChangeComplete = vi.fn();
      const { rerender } = render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: any) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

      await rerender({ mode: 'manual-unmount', open: true, onOpenChangeComplete });
      await rerender({ mode: 'manual-unmount', open: false, onOpenChangeComplete });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('ignores an opt-out on a canceled close', async () => {
      const user = userEvent.setup();
      let cancel = true;
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChange: (open: boolean, details: any) => {
          if (!open && cancel) {
            details.preventUnmountOnClose();
            details.cancel();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByRole('listbox')).not.toBe(null);
      cancel = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('keeps the opt-out when a controlled close is applied in a deferred update', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        deferOpenUpdate: true,
        onOpenChangeComplete,
        onOpenChange: (nextOpen: boolean, details: any) => {
          if (!nextOpen) {
            details.preventUnmountOnClose();
          }
        },
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      await user.click(screen.getByRole('option'));
      await waitFor(() =>
        expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false'),
      );
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

      flushSync(() => actions!.unmount());
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('closes through the `close` action so `onOpenChange` can opt out', () => {
      let actions: { close(): void; unmount(): void } | null = null;
      const reasons: string[] = [];
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChange: (open: boolean, details: any) => {
          reasons.push(details.reason);
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      flushSync(() => actions!.close());
      expect(reasons).toEqual([REASONS.imperativeAction]);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => actions!.unmount());
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('ignores `unmount` while the popup is open', () => {
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });
      const popup = screen.getByRole('listbox');

      flushSync(() => actions!.unmount());

      expect(screen.getByRole('listbox')).toBe(popup);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    });

    it('unmounts when `close` and `unmount` are called in one batch', () => {
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: any) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      flushSync(() => {
        actions!.close();
        actions!.unmount();
      });

      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('still unmounts on a later close after `unmount` was called while open', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      flushSync(() => actions!.unmount());
      expect(screen.queryByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    });

    it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      let optOut = true;

      render(RootLifecycleHost, {
        mode: 'manual-unmount-reopen-batch',
        defaultOpen: true,
        reopenOnCompleteOnce: true,
        getOptOut: () => optOut,
        onOpenChangeComplete,
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      flushSync(() => actions!.close());
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => actions!.unmount());
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      optOut = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('does not call `onOpenChange` when the `close` action is called while closed', () => {
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChange = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        onOpenChange,
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      flushSync(() => actions!.close());
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    it('completes closing once when `unmount` is called twice in one batch', async () => {
      const user = userEvent.setup();
      let actions: { close(): void; unmount(): void } | null = null;
      const onOpenChangeComplete = vi.fn();
      render(RootLifecycleHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: any) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
        onReady: (inst: any) => {
          actions = inst;
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => {
        actions!.unmount();
        actions!.unmount();
      });
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });
  });

  describe('server-side rendering', () => {
    it('sets combobox aria attributes on the input', async () => {
      const { ssrHtml, cleanup } = await renderAndHydrate({
        component: RootLifecycleHost,
        props: { mode: 'ssr-input' },
      });

      try {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = ssrHtml;
        const input = wrapper.querySelector('[data-testid="input"]');
        expect(input).not.toBeNull();
        expect(input).toHaveAttribute('role', 'combobox');
        expect(input).toHaveAttribute('aria-expanded', 'false');
        expect(input).toHaveAttribute('aria-autocomplete', 'list');
        expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      } finally {
        cleanup();
      }
    });

    it('sets combobox aria attributes on the trigger when input is inside popup', async () => {
      const { ssrHtml, cleanup } = await renderAndHydrate({
        component: RootLifecycleHost,
        props: { mode: 'ssr-trigger' },
      });

      try {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = ssrHtml;
        const trigger = wrapper.querySelector('[data-testid="trigger"]');
        expect(trigger).not.toBeNull();
        expect(trigger).toHaveAttribute('role', 'combobox');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      } finally {
        cleanup();
      }
    });

    it('does not link Combobox.Label to trigger before hydration', async () => {
      const { ssrHtml, cleanup } = await renderAndHydrate({
        component: RootLifecycleHost,
        props: { mode: 'ssr-label-inline' },
      });

      try {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = ssrHtml;
        const label = wrapper.querySelector('[data-testid="label"]');
        const trigger = wrapper.querySelector('[data-testid="trigger"]');
        expect(label?.id).not.toBe('');
        expect(trigger?.id).not.toBe('');
        expect(trigger).not.toHaveAttribute('aria-labelledby');
      } finally {
        cleanup();
      }
    });
  });

  it('does not focus input when closing via trigger click (input inside popup)', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'input-inside-popup-trigger-close' });

    const trigger = screen.getByTestId('trigger');
    await user.click(trigger);

    expect(await screen.findByRole('listbox')).not.toBe(null);

    const input = await screen.findByRole('combobox', { name: 'combobox-input' });
    await waitFor(() => expect(input).toHaveFocus());

    await user.click(trigger);
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  describe('input inside popup composition', () => {
    it('selects with the keyboard, restores focus, and resets the query on reopen', async () => {
      const user = userEvent.setup();
      render(RootLifecycleHost, { mode: 'input-inside-popup' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByTestId('input');
      await waitFor(() => expect(input).toHaveFocus());

      await user.type(input, 'ban');
      await user.keyboard('{ArrowDown}{Enter}');

      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveTextContent('Banana');

      await user.click(trigger);

      const reopenedInput = await screen.findByTestId('input');
      expect(reopenedInput).toHaveValue('');

      const banana = await screen.findByRole('option', { name: 'Banana' });
      expect(banana).toHaveAttribute('aria-selected', 'true');
      await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
    });

    it('discards an uncommitted query on Escape and preserves the selection', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(RootLifecycleHost, {
        mode: 'input-inside-popup',
        defaultValue: 'Apple',
        onValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.type(await screen.findByTestId('input'), 'ban');
      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveTextContent('Apple');
      expect(onValueChange).not.toHaveBeenCalled();

      await user.click(trigger);

      expect(await screen.findByTestId('input')).toHaveValue('');
      expect(await screen.findByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(await screen.findByRole('option', { name: 'Banana' })).not.toBe(null);
    });

    it('keeps filtering responsive when the selection close is canceled', async () => {
      const user = userEvent.setup();
      render(RootLifecycleHost, {
        mode: 'input-inside-popup',
        items: ['Apple', 'Apricot', 'Banana'],
        onOpenChange: (open: boolean, eventDetails: any) => {
          if (!open) {
            eventDetails.cancel();
          }
        },
      });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      await user.type(input, 'ap');
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(screen.getByTestId('trigger')).toHaveTextContent('Apple');

      await user.clear(input);
      await user.type(input, 'ba');

      expect(await screen.findByRole('option', { name: 'Banana' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'Apple' })).toBe(null);
    });
  });

  it('does not aria-hide the input group when the input is outside the popup', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'input-group-aria-hide' });

    const input = screen.getByTestId('input');
    const group = screen.getByTestId('group');

    await user.click(input);
    expect(await screen.findByRole('listbox')).not.toBe(null);
    await Promise.resolve();

    expect(input).toHaveFocus();
    expect(group).not.toHaveAttribute('aria-hidden', 'true');
  });

  it('dismisses the popup when clicking a plain wrapper around the input', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'plain-wrapper' });

    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('listbox')).not.toBe(null);

    await user.click(screen.getByTestId('pad'));

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });

  it('does not dismiss when pressing portalled content inside the popup but outside the list', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'portalled-content' });

    await user.click(screen.getByText('Portalled content'));

    expect(screen.getByRole('listbox')).not.toBe(null);
  });

  it('does not navigate the list with arrow keys from portalled controls inside the popup', () => {
    render(RootLifecycleHost, { mode: 'portalled-control' });

    const portalledControl = screen.getByRole('button', { name: 'Portalled control' });
    portalledControl.focus();
    fireEvent.keyDown(portalledControl, { key: 'ArrowDown' });

    expect(screen.getByTestId('active-index')).toHaveTextContent('null');
  });

  it('does not dismiss when pressing content inside a nested popover', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'nested-popover' });

    await user.click(screen.getByRole('button', { name: 'Open nested popover' }));

    await user.click(await screen.findByRole('button', { name: 'Nested focusable content' }));

    expect(screen.getByRole('listbox')).not.toBe(null);
  });

  it('wraps modal focus from popup controls back to the input', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'modal-focus-wrap' });

    const input = screen.getByRole('combobox');
    const extraControl = screen.getByRole('button', { name: 'Extra control' });

    await waitFor(() => expect(input).toHaveFocus());
    await user.tab();
    expect(extraControl).toHaveFocus();

    await user.tab();
    await waitFor(() => expect(input).toHaveFocus());
  });

  it('does not cause infinite re-renders when items becomes undefined', async () => {
    const { rerender } = render(RootLifecycleHost, { mode: 'items-undefined', items: [] });

    await rerender({ mode: 'items-undefined', items: undefined });

    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
  });

  it('hides the trigger when popup is open with input outside the popup', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'hide-trigger-outside' });

    await user.click(screen.getByTestId('input'));

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });

    const outside = screen.getByTestId('outside');
    const trigger = screen.getByTestId('trigger');

    await waitFor(() => {
      expect(isElementOrAncestorInert(outside)).toBe(true);
    });

    expect(isElementOrAncestorInert(trigger)).toBe(true);
  });

  it('does not render the start dismiss button while closed', () => {
    render(RootLifecycleHost, { mode: 'dismiss-closed' });

    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBe(null);
  });

  it('renders internal dismiss buttons before the input and after the popup', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'dismiss-modal-inside' });

    const popup = screen.getByTestId('popup');
    const input = screen.getByRole('combobox', { name: 'Combobox input' });
    const [startDismissButton, endDismissButton] = screen.getAllByRole('button', {
      name: 'Dismiss',
    });
    const outside = screen.getByTestId('outside');

    expect(input.previousElementSibling).toBe(startDismissButton);
    expect(popup.nextElementSibling).toBe(endDismissButton);
    expect(startDismissButton).not.toHaveAttribute('tabindex');
    expect(endDismissButton).not.toHaveAttribute('tabindex');

    await waitFor(() => {
      expect(isElementOrAncestorInert(outside)).toBe(true);
    });

    await user.click(endDismissButton!);

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });

  it('renders an internal dismiss button for the input-outside-popup pattern', async () => {
    const user = userEvent.setup();
    render(RootLifecycleHost, { mode: 'dismiss-closed' });

    await user.click(screen.getByTestId('input'));

    const popup = await screen.findByTestId('popup');
    const input = screen.getByTestId('input');
    const [startDismissButton, endDismissButton] = screen.getAllByRole('button', {
      name: 'Dismiss',
    });

    expect(input.previousElementSibling).toBe(startDismissButton);
    expect(popup.nextElementSibling).toBe(endDismissButton);
    expect(startDismissButton).not.toHaveAttribute('tabindex');
    expect(endDismissButton).not.toHaveAttribute('tabindex');

    await user.click(startDismissButton!);

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });
});
