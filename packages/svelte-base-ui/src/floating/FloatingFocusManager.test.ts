import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { InteractionType } from './types.js';
import FFMBasicHost from './__fixtures__/FFMBasicHost.svelte';
import FFMExtendedHost from './__fixtures__/FFMExtendedHost.svelte';
import FFMNestedDialog from './__fixtures__/FFMNestedDialog.svelte';
import FFMNavigationHost from './__fixtures__/FFMNavigationHost.svelte';
import FFMIframePopover from './__fixtures__/FFMIframePopover.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function isFocused(element: Element): boolean {
  let doc: Document | null = element.ownerDocument;
  let current: Element = element;

  while (doc) {
    if (doc.activeElement !== current) {
      return false;
    }

    const frame: Element | null = doc.defaultView?.frameElement ?? null;
    if (!frame) {
      return true;
    }

    current = frame;
    doc = frame.ownerDocument;
  }

  return true;
}

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (callback: FrameRequestCallback): number => {
      callback(0);
      return 0;
    },
  );

  Object.defineProperty(HTMLElement.prototype, 'inert', {
    configurable: true,
    enumerable: false,
    writable: true,
    value: true,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('FloatingFocusManager', () => {
  describe('prop: initialFocus', () => {
    test('default behavior focuses first tabbable element', async () => {
      render(FFMBasicHost);

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('one')).toHaveFocus();
    });

    test('default behavior focuses the checked radio in a named group', async () => {
      render(FFMBasicHost, { props: { scenario: 'radio' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('radio-two')).toHaveFocus();
    });

    test('ref', async () => {
      render(FFMBasicHost, { props: { initialFocus: 'two' } });
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('two')).toHaveFocus();
    });

    test('respects autoFocus', async () => {
      render(FFMBasicHost, { props: { scenario: 'autofocus' } });
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).toHaveFocus();
    });

    test('focuses without a frame delay when a screen reader press opens it', async () => {
      render(FFMBasicHost, { props: { scenario: 'mousedown' } });

      flushSync(() => {
        void fireEvent.mouseDown(screen.getByTestId('reference'), { detail: 0 });
      });

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
      await flushMicrotasks();

      expect(screen.getByTestId('one')).toHaveFocus();
    });

    test('keeps the frame delay for a real mouse press', async () => {
      render(FFMBasicHost, { props: { scenario: 'mousedown' } });

      flushSync(() => {
        void fireEvent.mouseDown(screen.getByTestId('reference'), { detail: 1 });
      });

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
      await flushMicrotasks();

      expect(screen.getByTestId('one')).not.toHaveFocus();
    });
  });

  describe('prop: returnFocus', () => {
    test('when true', async () => {
      const { rerender } = render(FFMBasicHost);

      screen.getByTestId('reference').focus();
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('one')).toHaveFocus();

      flushSync(() => {
        screen.getByTestId('two').focus();
      });

      await rerender({ returnFocus: false });

      expect(screen.getByTestId('two')).toHaveFocus();

      await fireEvent.click(screen.getByTestId('three'));
      expect(screen.getByTestId('reference')).not.toHaveFocus();
    });

    test('when false', async () => {
      render(FFMBasicHost, { props: { returnFocus: false } });

      screen.getByTestId('reference').focus();
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('one')).toHaveFocus();

      await fireEvent.click(screen.getByTestId('three'));
      expect(screen.getByTestId('reference')).not.toHaveFocus();
    });

    test('ref', async () => {
      render(FFMBasicHost, { props: { scenario: 'return-ref' } });
      screen.getByTestId('reference').focus();
      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await fireEvent.click(screen.getByTestId('three'));
      await flushMicrotasks();
      expect(screen.getByTestId('focus-target')).toHaveFocus();
    });

    test('always returns to the reference for nested elements', async () => {
      const user = userEvent.setup();
      render(FFMNestedDialog, { props: { scenario: 'nested-return' } });

      await user.click(screen.getByTestId('open-dialog'));
      await user.click(screen.getByTestId('open-nested-dialog'));

      expect(screen.getByTestId('close-nested-dialog')).toBeInTheDocument();

      await fireEvent.pointerDown(document.body);
      expect(screen.queryByTestId('close-nested-dialog')).not.toBeInTheDocument();

      await fireEvent.pointerDown(document.body);
      expect(screen.queryByTestId('close-dialog')).not.toBeInTheDocument();
    });

    test('return to the first focusable descendent of the reference, if the reference is not focusable', async () => {
      const user = userEvent.setup();
      render(FFMNestedDialog, { props: { scenario: 'non-focusable-ref' } });

      screen.getByTestId('open-dialog').focus();
      await user.keyboard('{Enter}');

      expect(screen.getByTestId('close-dialog')).toBeInTheDocument();

      await user.keyboard('{Escape}');

      expect(screen.queryByTestId('close-dialog')).not.toBeInTheDocument();
      expect(screen.getByTestId('open-dialog')).toHaveFocus();
    });

    test('preserves tabbable context next to reference element if removed (modal)', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'remove-ref', modal: true } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await fireEvent.click(screen.getByTestId('remove'));
      await flushMicrotasks();

      await user.tab();
      expect(screen.getByTestId('fallback')).toHaveFocus();
    });

    test('preserves tabbable context next to reference element if removed (non-modal)', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'remove-ref', modal: false } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await fireEvent.click(screen.getByTestId('remove'));
      await flushMicrotasks();

      await user.tab();
      expect(screen.getByTestId('fallback')).toHaveFocus();
    });

    test('does not return focus to reference on outside press when preventScroll is not supported', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'outside-press' } });

      await user.click(screen.getByText('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveFocus();

      await user.click(document.body);
      await flushMicrotasks();

      expect(screen.getByText('reference')).not.toHaveFocus();
    });

    test('returns focus to reference on outside press when preventScroll is supported', async () => {
      const user = userEvent.setup();
      const originalFocus = HTMLElement.prototype.focus;
      Object.defineProperty(HTMLElement.prototype, 'focus', {
        configurable: true,
        writable: true,
        value(options: any) {
          void (options && options.preventScroll);
          return originalFocus.call(this, options);
        },
      });

      try {
        render(FFMBasicHost, { props: { scenario: 'outside-press' } });

        await user.click(screen.getByText('reference'));
        await flushMicrotasks();

        expect(screen.getByTestId('floating')).toHaveFocus();

        await user.click(document.body);
        await flushMicrotasks();

        expect(screen.getByText('reference')).toHaveFocus();
      } finally {
        HTMLElement.prototype.focus = originalFocus;
      }
    });

    test('passes focusVisible when returning focus after keyboard close', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'outside-press' } });

      const reference = screen.getByText('reference');
      await user.click(reference);
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveFocus();

      const focusSpy = vi.spyOn(reference, 'focus');

      try {
        await user.keyboard('{Escape}');

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({
            preventScroll: true,
            focusVisible: true,
          });
        });
      } finally {
        focusSpy.mockRestore();
      }
    });

    test('omits focusVisible when returning focus after pointer close', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'outside-press' } });

      const reference = screen.getByText('reference');
      await user.click(reference);
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveFocus();

      const focusSpy = vi.spyOn(reference, 'focus');

      try {
        await user.click(reference);

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
        });
        expect(focusSpy).not.toHaveBeenCalledWith(
          expect.objectContaining({ focusVisible: true }),
        );
      } finally {
        focusSpy.mockRestore();
      }
    });

    test('does not return focus while open when the reference changes', async () => {
      const user = userEvent.setup();
      const { rerender } = render(FFMBasicHost, { props: { scenario: 'change-ref' } });

      await user.click(screen.getByTestId('first'));
      await flushMicrotasks();

      const child = screen.getByTestId('child');
      flushSync(() => {
        child.focus();
      });

      await rerender({ scenario: 'change-ref', useSecond: true });
      await flushMicrotasks();

      expect(child).toHaveFocus();

      await user.click(screen.getByTestId('close'));
      await flushMicrotasks();

      expect(screen.getByTestId('second')).toHaveFocus();
    });

    test('does not insert fallback element when return element is falsy', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'falsy-return' } });

      const reference = screen.getByTestId('reference');
      await user.click(reference);
      await flushMicrotasks();

      expect(reference.nextElementSibling).toBeNull();

      await user.click(screen.getByTestId('close'));

      await waitFor(() => {
        expect(screen.queryByTestId('close')).toBeNull();
      });

      expect(reference.nextElementSibling).toBeNull();
    });
  });

  describe('iframe focus navigation', () => {
    function mountInIframe() {
      const wrapper = document.createElement('div');
      const link1 = document.createElement('a');
      link1.href = '#';
      link1.textContent = 'Outside link 1';
      const iframe = document.createElement('iframe');
      iframe.setAttribute('data-testid', 'iframe');
      iframe.src = 'about:blank';
      iframe.style.height = '300px';
      const link2 = document.createElement('a');
      link2.href = '#';
      link2.textContent = 'Outside link 2';
      wrapper.append(link1, iframe, link2);
      document.body.append(wrapper);

      const iframeDoc = iframe.contentWindow!.document;
      iframeDoc.open();
      iframeDoc.write('<div id="rootIframe"></div>');
      iframeDoc.close();
      const rootIframe = iframeDoc.getElementById('rootIframe')!;
      const instance = mount(FFMIframePopover, {
        target: rootIframe,
        props: { iframeRoot: rootIframe },
      });

      return {
        iframeDoc,
        iframeWithin: within(iframeDoc.body),
        cleanupIframe: () => {
          void unmount(instance);
          wrapper.remove();
        },
      };
    }

    test('tabs from the popover to the next element in the iframe', async () => {
      const { iframeDoc, iframeWithin, cleanupIframe } = mountInIframe();
      try {
        const user = userEvent.setup({ document: iframeDoc });
        await user.click(iframeWithin.getByRole('button', { name: 'Open' }));
        expect(iframeDoc.contains(iframeWithin.getByTestId('popover'))).toBe(true);

        await user.tab();
        await user.tab();

        expect(isFocused(iframeWithin.getByText('next iframe link'))).toBe(true);
      } finally {
        cleanupIframe();
      }
    });

    test('shift+tab from the popover to the previous element in the iframe', async () => {
      const { iframeDoc, iframeWithin, cleanupIframe } = mountInIframe();
      try {
        const user = userEvent.setup({ document: iframeDoc });
        await user.click(iframeWithin.getByRole('button', { name: 'Open' }));
        expect(iframeDoc.contains(iframeWithin.getByTestId('popover'))).toBe(true);

        await user.tab({ shift: true });

        expect(isFocused(iframeWithin.getByRole('button', { name: 'Open' }))).toBe(true);
      } finally {
        cleanupIframe();
      }
    });
  });

  describe('prop: modal', () => {
    test('when true', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { modal: true } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await user.tab();
      expect(screen.getByTestId('two')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('three')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('one')).toHaveFocus();

      await user.tab({ shift: true });
      expect(screen.getByTestId('three')).toHaveFocus();

      await user.tab({ shift: true });
      expect(screen.getByTestId('two')).toHaveFocus();

      await user.tab({ shift: true });
      expect(screen.getByTestId('one')).toHaveFocus();

      await user.tab({ shift: true });
      expect(screen.getByTestId('three')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('one')).toHaveFocus();
    });

    test('when false', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { modal: false } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await user.tab();
      expect(screen.getByTestId('two')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('three')).toHaveFocus();

      await user.tab();

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(screen.getByTestId('last')).toHaveFocus();
    });

    test('closeOnFocusOut: false keeps a non-modal element open when focus leaves', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { modal: false, closeOnFocusOut: false } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toBeInTheDocument();

      await user.tab();
      expect(screen.getByTestId('two')).toHaveFocus();

      await user.tab();
      expect(screen.getByTestId('three')).toHaveFocus();

      await user.tab();
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toBeInTheDocument();
      expect(screen.getByTestId('last')).toHaveFocus();
    });

    test('clicking a nested click trigger does not suppress the next focus-out close', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'nested-trigger' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await user.click(screen.getByTestId('nested-trigger'));
      await waitFor(() => {
        expect(screen.getByTestId('nested-trigger')).toHaveFocus();
      });

      await user.tab();

      await waitFor(() => {
        expect(screen.queryByTestId('floating')).not.toBeInTheDocument();
      });
      expect(screen.getByTestId('last')).toHaveFocus();
    });

    test('false - comboboxes do not hide all other nodes', async () => {
      render(FFMBasicHost, { props: { scenario: 'combobox-non-modal' } });

      await fireEvent.focus(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('reference')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('floating')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('inert');
    });

    test('fallback to floating element when it has no tabbable content', async () => {
      const user = userEvent.setup();
      render(FFMBasicHost, { props: { scenario: 'fallback-no-tabbable' } });
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByTestId('floating')).toHaveFocus();
      });
      await user.tab();
      expect(screen.getByTestId('floating')).toHaveFocus();
      await user.tab({ shift: true });
      expect(screen.getByTestId('floating')).toHaveFocus();
    });

    test('mixed modality and nesting', async () => {
      const user = userEvent.setup();
      render(FFMNestedDialog, { props: { scenario: 'mixed-modality' } });

      await user.click(screen.getByTestId('open-dialog'));
      await user.click(screen.getByTestId('open-nested-dialog'));

      expect(screen.getByTestId('close-dialog')).toBeInTheDocument();
      expect(screen.getByTestId('close-nested-dialog')).toBeInTheDocument();
    });

    test('true - applies aria-hidden to outside nodes', async () => {
      render(FFMBasicHost, { props: { scenario: 'aria-hidden' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('reference')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByTestId('floating')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('aria-live')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('btn-1')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByTestId('btn-2')).toHaveAttribute('aria-hidden', 'true');

      await fireEvent.click(screen.getByTestId('reference'));

      expect(screen.getByTestId('reference')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('aria-live')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('aria-hidden');
    });

    test('true - keeps supplied inside elements outside the floating node exposed to assistive tech', async () => {
      render(FFMBasicHost, { props: { scenario: 'inside-elements' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('dismiss')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByTestId('outside-wrapper')).toHaveAttribute('aria-hidden', 'true');
    });

    test('false - does not apply inert to outside nodes', async () => {
      render(FFMBasicHost, { props: { scenario: 'non-modal-inert' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('aria-live')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('reference')).toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('outside-wrapper')).toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('data-base-ui-inert');

      await fireEvent.click(screen.getByTestId('reference'));

      expect(screen.getByTestId('reference')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('outside-wrapper')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('data-base-ui-inert');
    });

    test('false - keeps marker on top-level outside ancestor when reference has siblings', async () => {
      render(FFMBasicHost, { props: { scenario: 'non-modal-siblings' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).not.toHaveAttribute('inert');
      expect(screen.getByTestId('outside-wrapper')).toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('outside-sibling')).toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('reference')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('nested-wrapper')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('nested-btn')).not.toHaveAttribute('data-base-ui-inert');

      await fireEvent.click(screen.getByTestId('reference'));

      expect(screen.getByTestId('outside-wrapper')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('outside-sibling')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('reference')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-1')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('btn-2')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('nested-wrapper')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('nested-btn')).not.toHaveAttribute('data-base-ui-inert');
    });
  });

  describe('prop: disabled', () => {
    test('true -> false', async () => {
      render(FFMExtendedHost, { props: { scenario: 'disabled-true-to-false' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();
      expect(screen.getByTestId('floating')).not.toHaveFocus();
      await fireEvent.click(screen.getByTestId('toggle'));
      await flushMicrotasks();
      await waitFor(() => {
        expect(screen.getByTestId('floating')).toHaveFocus();
      });
    });

    test('when false', async () => {
      render(FFMExtendedHost, { props: { scenario: 'disabled-false' } });

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();
      expect(screen.getByTestId('floating')).toHaveFocus();
    });

    test('supports keepMounted behavior', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'keep-mounted' } });
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).not.toHaveFocus();

      await fireEvent.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByTestId('child')).toHaveFocus();
      });

      await user.tab();
      expect(screen.getByTestId('after')).toHaveFocus();

      await user.tab({ shift: true });

      await fireEvent.click(screen.getByTestId('reference'));
      expect(screen.getByTestId('child')).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(screen.getByTestId('reference')).toHaveFocus();
    });

    test('treats a returnFocus resolver returning true as explicit', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'return-resolver-true' } });

      await user.click(screen.getByTestId('reference'));
      await waitFor(() => {
        expect(screen.getByTestId('child')).toHaveFocus();
      });

      await user.click(screen.getByTestId('close'));
      await waitFor(() => {
        expect(screen.getByTestId('reference')).toHaveFocus();
      });
    });

    test('uses the latest explicitReturnFocus value without moving focus while open', async () => {
      const user = userEvent.setup();
      const { rerender } = render(FFMExtendedHost, {
        props: { scenario: 'explicit-return', explicitReturnFocus: true },
      });

      await user.click(screen.getByTestId('reference'));
      await waitFor(() => {
        expect(screen.getByTestId('child')).toHaveFocus();
      });

      await rerender({ scenario: 'explicit-return', explicitReturnFocus: false });
      expect(screen.getByTestId('child')).toHaveFocus();

      const close = screen.getByTestId('close');
      await user.click(close);
      expect(close).toHaveFocus();
    });

    test('resets close modality between keep-mounted open sessions', async () => {
      const user = userEvent.setup();
      const finalFocus = vi.fn((_closeType: InteractionType) => true);
      render(FFMExtendedHost, {
        props: { scenario: 'keep-mounted-modality', finalFocus },
      });

      const reference = screen.getByTestId('reference');
      const focusSpy = vi.spyOn(reference, 'focus');

      try {
        await user.click(reference);
        await waitFor(() => {
          expect(screen.getByTestId('child')).toHaveFocus();
        });

        await user.keyboard('{Escape}');
        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({
            preventScroll: true,
            focusVisible: true,
          });
        });
        expect(finalFocus).toHaveBeenLastCalledWith('keyboard');

        focusSpy.mockClear();

        await user.click(reference);
        await waitFor(() => {
          expect(screen.getByTestId('child')).toHaveFocus();
        });

        await fireEvent.click(screen.getByTestId('controlled-close'));

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
        });
        expect(focusSpy).not.toHaveBeenCalledWith(
          expect.objectContaining({ focusVisible: true }),
        );
        expect(finalFocus).toHaveBeenLastCalledWith('');

        focusSpy.mockClear();
        finalFocus.mockClear();

        await fireEvent.click(screen.getByTestId('controlled-open'));
        await waitFor(() => {
          expect(screen.getByTestId('child')).toHaveFocus();
        });

        await fireEvent.pointerDown(reference, { pointerType: 'mouse' });
        await fireEvent.click(screen.getByTestId('controlled-close'));

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
        });
        expect(focusSpy).not.toHaveBeenCalledWith(
          expect.objectContaining({ focusVisible: true }),
        );
        expect(finalFocus).toHaveBeenCalledWith('');

        focusSpy.mockClear();
        finalFocus.mockClear();

        await fireEvent.click(screen.getByTestId('controlled-open'));
        await waitFor(() => {
          expect(screen.getByTestId('child')).toHaveFocus();
        });

        await fireEvent.click(reference, { detail: 0 });

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({
            preventScroll: true,
            focusVisible: true,
          });
        });
        expect(finalFocus).toHaveBeenCalledWith('keyboard');
      } finally {
        focusSpy.mockRestore();
      }
    });

    test.each<{
      name: string;
      pointerType: string | null;
      detail: number;
      expected: InteractionType;
    }>([
      {
        name: 'zero detail after a mouse pointerdown',
        pointerType: 'mouse',
        detail: 0,
        expected: 'keyboard',
      },
      {
        name: 'nonzero detail after a touch pointerdown',
        pointerType: 'touch',
        detail: 1,
        expected: 'touch',
      },
      {
        name: 'nonzero detail after a pen pointerdown',
        pointerType: 'pen',
        detail: 1,
        expected: 'pen',
      },
      {
        name: 'nonzero detail without a pointerdown',
        pointerType: null,
        detail: 1,
        expected: 'mouse',
      },
    ])(
      'classifies a click with an empty pointerType: $name',
      async ({ pointerType, detail, expected }) => {
        const finalFocus = vi.fn((_closeType: InteractionType) => true);

        render(FFMExtendedHost, {
          props: { scenario: 'empty-pointer-type', finalFocus },
        });

        const reference = screen.getByTestId('reference');

        if (pointerType) {
          await fireEvent.pointerDown(reference, { pointerType });
        }

        const clickEvent = new PointerEvent('click', {
          bubbles: true,
          cancelable: true,
          detail,
          pointerType: '',
        });
        await fireEvent(reference, clickEvent);

        await waitFor(() => {
          expect(finalFocus).toHaveBeenCalledWith(expected);
        });
      },
    );

    test('preserves keyboard close modality when reopening before focus restoration', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'reopen-on-close' } });

      const reference = screen.getByTestId('reference');
      const focusSpy = vi.spyOn(reference, 'focus');

      try {
        await user.click(reference);
        await waitFor(() => {
          expect(screen.getByTestId('child')).toHaveFocus();
        });

        await fireEvent.click(screen.getByTestId('reopen-on-close'));
        await user.keyboard('{Escape}');

        await waitFor(() => {
          expect(focusSpy).toHaveBeenCalledWith({
            preventScroll: true,
            focusVisible: true,
          });
        });
        expect(screen.getByTestId('open-state')).toHaveTextContent('true');
      } finally {
        focusSpy.mockRestore();
      }
    });

    test('clears outside pointer state between keep-mounted open sessions', async () => {
      const user = userEvent.setup();
      let readInsideReactTree = () => false;

      render(FFMExtendedHost, {
        props: {
          scenario: 'clear-outside-pointer',
          onReadInsideTreeReady: (reader: () => boolean) => {
            readInsideReactTree = reader;
          },
        },
      });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByTestId('child')).toHaveFocus();
      });

      await fireEvent.pointerDown(screen.getByTestId('after'));
      await flushMicrotasks();

      expect(screen.getByTestId('open-state')).toHaveTextContent('false');

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByTestId('child')).toHaveFocus();
      });

      void fireEvent.focusOut(screen.getByTestId('child'), {
        relatedTarget: screen.getByTestId('after'),
      });

      expect(readInsideReactTree()).toBe(true);
    });
  });

  describe('non-modal + FloatingPortal', () => {
    test('focuses inside element, tabbing out focuses last document element', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'portal-non-modal' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('inside')).toHaveFocus();

      await user.tab();

      expect(screen.queryByTestId('floating')).not.toBeInTheDocument();
      expect(screen.getByTestId('last')).toHaveFocus();
    });

    test('does not mark reference siblings due to outside focus guards', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'portal-siblings' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toBeInTheDocument();
      expect(screen.getByTestId('reference')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('reference-sibling-1')).not.toHaveAttribute('data-base-ui-inert');
      expect(screen.getByTestId('reference-sibling-2')).not.toHaveAttribute('data-base-ui-inert');
    });

    test('renders the aria-owns owner without changing regular reference semantics', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'portal-aria-owns' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      const reference = screen.getByTestId('reference');
      const portalNode = screen.getByTestId('floating').closest('[data-base-ui-portal]');
      const portalNodeId = portalNode?.id ?? '';
      const owner = portalNode?.ownerDocument.querySelector('span[aria-owns]');

      expect(portalNodeId).not.toBe('');
      expect(owner).not.toHaveAttribute('role');
      expect(owner).toHaveAttribute('aria-owns', portalNodeId);
      expect(reference).not.toHaveAttribute('aria-owns');
    });

    test('supports setting the aria-owns owner role explicitly', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'portal-owner-role' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      const portalNode = screen.getByTestId('floating').closest('[data-base-ui-portal]');
      const owner = portalNode?.ownerDocument.querySelector('span[aria-owns]');

      expect(portalNode).not.toBe(null);
      expect(owner).toHaveAttribute('role', 'group');
    });

    test('shift+tab', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'portal-non-modal' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      await user.tab({ shift: true });
      expect(screen.getByTestId('floating')).toBeInTheDocument();

      await user.tab({ shift: true });
      expect(screen.queryByTestId('floating')).not.toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    test('does not focus reference when hovering it', async () => {
      const user = userEvent.setup();
      render(FFMNavigationHost);
      await user.hover(screen.getByText('Product'));
      await user.unhover(screen.getByText('Product'));
      expect(screen.getByText('Product')).not.toHaveFocus();
    });

    test('returns focus to reference when floating element was opened by hover but is closed by esc key', async () => {
      const user = userEvent.setup();
      render(FFMNavigationHost);
      await user.hover(screen.getByText('Product'));
      await flushMicrotasks();
      await user.keyboard('{Escape}');
      expect(screen.getByText('Product')).toHaveFocus();
    });

    test('returns focus to reference when floating element was opened by hover but is closed by an explicit close button', async () => {
      render(FFMNavigationHost);
      await userEvent.hover(screen.getByText('Product'));
      await flushMicrotasks();
      await userEvent.click(screen.getByText('Close').parentElement!);
      await userEvent.keyboard('{Tab}');
      expect(screen.getByText('Close')).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByText('Product')).toHaveFocus();
    });

    test('does not re-open after closing via escape key', async () => {
      render(FFMNavigationHost);
      await userEvent.hover(screen.getByText('Product'));
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByText('Link 1')).not.toBeInTheDocument();
    });

    test('closes when unhovering floating element even when focus is inside it', async () => {
      render(FFMNavigationHost);
      await userEvent.hover(screen.getByText('Product'));
      await userEvent.click(screen.getByTestId('subnavigation'));
      await userEvent.unhover(screen.getByTestId('subnavigation'));
      await userEvent.hover(screen.getByText('Product'));
      await userEvent.unhover(screen.getByText('Product'));
      expect(screen.queryByTestId('subnavigation')).not.toBeInTheDocument();
    });
  });

  describe('prop: restoreFocus', () => {
    test('restores focus to the nearest tabbable element when the focused element becomes hidden', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'restore-focus', restoreFocus: true } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      const two = screen.getByRole('button', { name: 'two' });
      const three = screen.getByRole('button', { name: 'three' });

      expect(two).toHaveFocus();

      document.body.tabIndex = -1;
      two.style.visibility = 'hidden';
      document.body.focus();

      await waitFor(() => {
        expect(three).toHaveFocus();
      });
    });
  });

  describe('combobox, focus return, hover and tabIndex scenarios', () => {
    test('trapped combobox prevents focus moving outside floating element', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'trapped-combobox' } });

      await user.click(screen.getByTestId('input'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).not.toHaveFocus();
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'two' })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      await flushMicrotasks();
    });

    test('untrapped combobox creates non-modal focus management', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'untrapped-combobox' } });

      await user.click(screen.getByTestId('input'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      await user.tab({ shift: true });
      expect(screen.getByTestId('input')).toHaveFocus();
    });

    test('returns focus to last connected element', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'last-connected' } });

      await user.click(screen.getByTestId('parent-reference'));
      await flushMicrotasks();
      expect(screen.getByTestId('parent-floating-reference')).toHaveFocus();
      await user.click(screen.getByTestId('parent-floating-reference'));
      await flushMicrotasks();
      expect(screen.getByTestId('child-reference')).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(screen.getByTestId('parent-reference')).toHaveFocus();
    });

    test('focus is placed on element with floating props when floating element is a wrapper', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'wrapper-floating-props' } });

      await user.click(screen.getByRole('button'));
      await flushMicrotasks();

      expect(screen.getByTestId('inner')).toHaveFocus();
    });

    test('floating element closes upon tabbing out of modal combobox', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'modal-combobox-tabout' } });

      await user.click(screen.getByTestId('input'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).toHaveFocus();
      await user.tab();
      await flushMicrotasks();
      expect(screen.getByTestId('after')).toHaveFocus();
    });

    test('untrapped typeable combobox closes on second tab sequence (click -> tab -> click -> tab)', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'modal-combobox-tabout' } });

      await user.click(screen.getByTestId('input'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).toHaveFocus();

      await user.tab();
      await flushMicrotasks();
      expect(screen.getByTestId('after')).toHaveFocus();
      expect(screen.queryByTestId('floating')).not.toBeInTheDocument();

      await user.click(screen.getByTestId('input'));
      await flushMicrotasks();
      expect(screen.getByTestId('input')).toHaveFocus();

      await user.tab();
      await flushMicrotasks();
      expect(screen.getByTestId('after')).toHaveFocus();
      expect(screen.queryByTestId('floating')).not.toBeInTheDocument();
    });

    test('focus does not return to reference when floating element is triggered by hover', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'hover-no-return' } });

      const reference = screen.getByTestId('reference');
      flushSync(() => {
        reference.focus();
      });

      await user.hover(reference);
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveFocus();

      await user.unhover(screen.getByTestId('floating'));
      expect(screen.getByTestId('reference')).not.toHaveFocus();
    });

    test('uses aria-hidden instead of inert on outside nodes if opened with hover and modal=true', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'hover-aria-hidden' } });

      await user.hover(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByText('outside')).not.toHaveAttribute('inert');
      expect(screen.getByText('outside')).toHaveAttribute('aria-hidden', 'true');
    });

    test('floating element with no focusable elements and no listbox role gets tabIndex=0 when initialFocus is -1', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'tabindex-no-focusable' } });

      const reference = screen.getByTestId('reference');
      await user.click(reference);
      await flushMicrotasks();
      await fireEvent.focusOut(reference);
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '0');
    });

    test('floating element with managed tabIndex is downgraded once content becomes tabbable', async () => {
      const { rerender } = render(FFMExtendedHost, {
        props: { scenario: 'tabindex-downgrade', hasTabbableContent: false },
      });
      await flushMicrotasks();

      const reference = screen.getByTestId('reference');
      reference.focus();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('floating')).toHaveAttribute('data-tabindex', '0');

      await rerender({ scenario: 'tabindex-downgrade', hasTabbableContent: true });
      await flushMicrotasks();

      await fireEvent.focusOut(reference, { relatedTarget: screen.getByTestId('inside') });
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('floating')).toHaveAttribute('data-tabindex', '-1');
    });

    test('floating element with listbox role ignores tabIndex setting', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'tabindex-listbox' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '-1');
    });

    test('handles manual tabindex on dialog floating element', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'tabindex-manual' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '0');
      await user.tab({ shift: true });
      expect(screen.getByTestId('reference')).toHaveFocus();
      await user.tab();
      expect(screen.getByTestId('floating')).toHaveFocus();
    });

    test('standard tabbing back and forth of a non-modal floating element', async () => {
      const user = userEvent.setup();
      render(FFMExtendedHost, { props: { scenario: 'non-modal-tab-forth' } });

      await user.click(screen.getByTestId('reference'));
      await flushMicrotasks();

      expect(screen.getByTestId('floating')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('inner')).toHaveFocus();
      await user.tab({ shift: true });
      expect(screen.getByTestId('reference')).toHaveFocus();
      await user.tab();
      expect(screen.getByTestId('inner')).toHaveFocus();
    });
  });
});
