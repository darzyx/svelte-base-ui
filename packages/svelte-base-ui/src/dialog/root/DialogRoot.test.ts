import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync, mount, unmount } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import { SCROLL_LOCKER } from '../../utils/scrollLock.svelte.js';
import type { DialogRootChangeEventDetails } from '../index.js';
import DialogRootUpstreamHost from './__fixtures__/DialogRootUpstreamHost.svelte';

type TriggerVariant = 'contained' | 'detached' | 'multiple-detached';

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

function hasOwnScrollLock(doc: Document) {
  return doc.documentElement.style.overflowX === 'hidden';
}

describe('<Dialog.Root />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('reports nested drawer counts before passive effects', async () => {
    const { component } = render(DialogRootUpstreamHost, {
      scenario: 'passive-effect-order',
    });

    const initial = (component as any).getPassiveEffectOrderResult();
    expect(initial.mountedBeforePassive).toBe(true);

    flushSync(() => {
      (component as any).unmountNestedDrawer();
    });

    const after = (component as any).getPassiveEffectOrderResult();
    expect(after.unmountedBeforePassive).toBe(true);
  });

  it('keeps trigger ownership when another trigger mounts while open', async () => {
    const user = userEvent.setup();
    render(DialogRootUpstreamHost, { scenario: 'second-trigger-mounts-while-open' });

    const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
    await user.click(trigger1);

    const popup = await screen.findByRole('dialog');
    const trigger1Controls = trigger1.getAttribute('aria-controls');
    expect(trigger1Controls).toBe(popup.getAttribute('id'));

    await user.click(screen.getByRole('button', { name: 'Mount trigger 2' }));

    const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
    expect(trigger1).toHaveAttribute('aria-expanded', 'true');
    expect(trigger1.getAttribute('aria-controls')).toBe(trigger1Controls);
    expect(trigger2).toHaveAttribute('aria-expanded', 'false');
    expect(trigger2).not.toHaveAttribute('aria-controls');
  });

  describe.for([
    { name: 'contained triggers', variant: 'contained' as TriggerVariant },
    { name: 'detached triggers', variant: 'detached' as TriggerVariant },
    { name: 'multiple detached triggers', variant: 'multiple-detached' as TriggerVariant },
  ])('when using $name', ({ variant }) => {
    it('rewires dismiss interactions after closing and reopening', async () => {
      const user = userEvent.setup();
      render(DialogRootUpstreamHost, { scenario: 'rewire-dismiss', variant });

      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });

      await user.keyboard('[Escape]');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBe(null);
      });

      fireEvent.click(document.body);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
    });

    it('ARIA attributes', () => {
      render(DialogRootUpstreamHost, { scenario: 'aria', variant });

      const popup = screen.queryByRole('dialog');
      expect(popup).not.toBe(null);

      expect(screen.getByText('title text').getAttribute('id')).toBe(
        popup?.getAttribute('aria-labelledby'),
      );
      expect(screen.getByText('description text').getAttribute('id')).toBe(
        popup?.getAttribute('aria-describedby'),
      );
    });

    it('keeps accessible names and descriptions in sync when label parts change', async () => {
      const user = userEvent.setup();
      render(DialogRootUpstreamHost, { scenario: 'dynamic-labels', variant });

      const popup = screen.getByRole('dialog');
      const firstTitleId = screen.getByText('Title 1').getAttribute('id');
      const firstDescriptionId = screen.getByText('Description 1').getAttribute('id');

      expect(popup.getAttribute('aria-labelledby')).toBe(firstTitleId);
      expect(popup.getAttribute('aria-describedby')).toBe(firstDescriptionId);

      await user.click(screen.getByRole('button', { name: 'Change labels' }));

      const secondTitleId = screen.getByText('Title 2').getAttribute('id');
      const secondDescriptionId = screen.getByText('Description 2').getAttribute('id');

      await waitFor(() => {
        expect(popup.getAttribute('aria-labelledby')).toBe(secondTitleId);
      });
      await waitFor(() => {
        expect(popup.getAttribute('aria-describedby')).toBe(secondDescriptionId);
      });
      expect(secondTitleId).not.toBe(firstTitleId);
      expect(secondDescriptionId).not.toBe(firstDescriptionId);

      await user.click(screen.getByRole('button', { name: 'Change labels' }));

      await waitFor(() => {
        expect(popup).not.toHaveAttribute('aria-labelledby');
      });
      await waitFor(() => {
        expect(popup).not.toHaveAttribute('aria-describedby');
      });
    });

    describe('prop: onOpenChange', () => {
      it('reports no trigger when closing with an initial trigger id that is not mounted', async () => {
        const handleOpenChange = vi.fn();
        let actions: { close: () => void; unmount: () => void } | null = null;

        render(DialogRootUpstreamHost, {
          scenario: 'missing-initial-trigger',
          onOpenChange: handleOpenChange,
          onActionsReady: (a: { close: () => void; unmount: () => void } | null) => {
            actions = a;
          },
        });

        flushSync(() => {
          actions?.close();
        });

        expect(handleOpenChange.mock.calls.length).toBe(1);
        expect(handleOpenChange.mock.calls[0][0]).toBe(false);
        expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.imperativeAction);
        expect(handleOpenChange.mock.calls[0][1].trigger).toBe(undefined);
      });

      it('calls onOpenChange with the reason for change when user clicks backdrop while the modal dialog is open', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'backdrop-modal-openchange',
          variant,
          onOpenChange: handleOpenChange,
        });

        await user.click(screen.getByRole('presentation', { hidden: true }));

        expect(handleOpenChange.mock.calls.length).toBe(1);
        expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
      });

      it('calls onOpenChange with the reason for change when user clicks outside while the non-modal dialog is open', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'outside-nonmodal-openchange',
          variant,
          onOpenChange: handleOpenChange,
        });

        await user.click(document.body);

        expect(handleOpenChange.mock.calls.length).toBe(1);
        expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
      });

      it('emits a single internal openchange when closing on Escape', async () => {
        const user = userEvent.setup();
        const handleInternalOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'internal-openchange-escape',
          variant,
          onInternalOpenChange: handleInternalOpenChange,
        });

        await user.keyboard('[Escape]');
        await flushMicrotasks();

        expect(handleInternalOpenChange.mock.calls.length).toBe(1);
        expect(handleInternalOpenChange.mock.calls[0][0]).toMatchObject({
          open: false,
          reason: REASONS.escapeKey,
        });
      });

      it('does not emit internal openchange when an Escape close is canceled', async () => {
        const user = userEvent.setup();
        const handleInternalOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'internal-openchange-escape',
          variant,
          onOpenChange: (nextOpen: boolean, eventDetails: DialogRootChangeEventDetails) => {
            if (!nextOpen) {
              eventDetails.cancel();
            }
          },
          onInternalOpenChange: handleInternalOpenChange,
        });

        await user.keyboard('[Escape]');
        await flushMicrotasks();

        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(handleInternalOpenChange.mock.calls.length).toBe(0);
      });
    });

    describe('prop: disablePointerDismissal', () => {
      it.each([
        { disablePointerDismissal: true, expectDismissed: false, outcome: 'does not close' },
        { disablePointerDismissal: false, expectDismissed: true, outcome: 'closes' },
        { disablePointerDismissal: undefined, expectDismissed: true, outcome: 'closes' },
      ])(
        '$outcome the dialog when clicking outside if disablePointerDismissal=$disablePointerDismissal',
        async ({ disablePointerDismissal, expectDismissed }) => {
          const handleOpenChange = vi.fn();

          render(DialogRootUpstreamHost, {
            scenario: 'disable-pointer-dismissal',
            variant,
            disablePointerDismissal,
            onOpenChange: handleOpenChange,
          });

          const outside = screen.getByTestId('outside');

          fireEvent.mouseDown(outside);
          fireEvent.click(outside);
          expect(handleOpenChange.mock.calls.length === 1).toBe(expectDismissed);
          expect(screen.queryByRole('dialog') === null).toBe(expectDismissed);
        },
      );
    });

    describe('outside press event with backdrops', () => {
      it('uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown', async () => {
        const handleOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'intentional-user-backdrop',
          variant,
          onOpenChange: handleOpenChange,
        });

        const backdrop = screen.getByTestId('backdrop');

        fireEvent.mouseDown(backdrop);
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(handleOpenChange.mock.calls.length).toBe(0);

        fireEvent.click(backdrop);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(handleOpenChange.mock.calls.length).toBe(1);
      });

      it('uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown', async () => {
        const handleOpenChange = vi.fn();

        render(DialogRootUpstreamHost, {
          scenario: 'intentional-internal-backdrop',
          variant,
          onOpenChange: handleOpenChange,
        });

        const internalBackdrop = screen.getByRole('presentation', { hidden: true });

        fireEvent.mouseDown(internalBackdrop);
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(handleOpenChange.mock.calls.length).toBe(0);

        fireEvent.click(internalBackdrop);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(handleOpenChange.mock.calls.length).toBe(1);
      });

      it('closing via intentional outside press with user backdrop (modal=true): works when portaled into a shadow DOM', async () => {
        const handleOpenChange = vi.fn();

        const container = document.body.appendChild(document.createElement('div'));
        const shadowRoot = container.attachShadow({ mode: 'open' });

        try {
          render(DialogRootUpstreamHost, {
            scenario: 'shadow-user-backdrop',
            variant,
            portalContainer: shadowRoot,
            onOpenChange: handleOpenChange,
          });

          const backdrop = shadowRoot.querySelector('[data-testid="backdrop"]') as HTMLElement;

          fireEvent.click(backdrop);
          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });
          expect(handleOpenChange.mock.calls.length).toBe(1);
        } finally {
          container.remove();
        }
      });

      it('closing via outside press: works when clicking another element inside the same shadow root', async () => {
        const handleOpenChange = vi.fn();

        const host = document.body.appendChild(document.createElement('div'));
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);

        try {
          render(
            DialogRootUpstreamHost,
            {
              target: container,
              props: {
                scenario: 'shadow-same-root',
                variant,
                portalContainer: shadowRoot,
                onOpenChange: handleOpenChange,
              },
            },
          );

          const outsideButton = shadowRoot.querySelector('[data-testid="outside"]') as HTMLElement;

          fireEvent.click(outsideButton);

          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });

          expect(handleOpenChange.mock.calls.length).toBe(1);
          expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
        } finally {
          host.remove();
        }
      });

      it('closing via outside press: works when clicking outside the shadow root', async () => {
        const handleOpenChange = vi.fn();

        const host = document.body.appendChild(document.createElement('div'));
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);

        try {
          render(
            DialogRootUpstreamHost,
            {
              target: container,
              props: {
                scenario: 'shadow-outside',
                variant,
                modal: false,
                portalContainer: shadowRoot,
                onOpenChange: handleOpenChange,
              },
            },
          );

          fireEvent.click(document.body);

          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });

          expect(handleOpenChange.mock.calls.length).toBe(1);
          expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
        } finally {
          host.remove();
        }
      });

      it('closing via outside press: works for a modal dialog when clicking outside the shadow root', async () => {
        const handleOpenChange = vi.fn();

        const host = document.body.appendChild(document.createElement('div'));
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);

        try {
          render(
            DialogRootUpstreamHost,
            {
              target: container,
              props: {
                scenario: 'shadow-outside',
                variant,
                modal: true,
                portalContainer: shadowRoot,
                onOpenChange: handleOpenChange,
              },
            },
          );

          fireEvent.click(document.body);

          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });

          expect(handleOpenChange.mock.calls.length).toBe(1);
          expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
        } finally {
          host.remove();
        }
      });
    });

    describe('prop: modal', () => {
      it('makes other interactive elements on the page inert when a modal dialog is open', () => {
        render(DialogRootUpstreamHost, {
          scenario: 'modal-default-open',
          variant,
          modal: true,
        });

        expect(screen.getByRole('presentation', { hidden: true })).not.toBe(null);
      });

      it('does not make other interactive elements on the page inert when a non-modal dialog is open', () => {
        render(DialogRootUpstreamHost, {
          scenario: 'modal-default-open',
          variant,
          modal: false,
        });

        expect(screen.queryByRole('presentation')).toBe(null);
      });

      it('should render an internal backdrop when `true`', async () => {
        const user = userEvent.setup();
        render(DialogRootUpstreamHost, {
          scenario: 'modal-internal-backdrop',
          variant,
          modal: true,
        });

        const trigger = screen.getByTestId('trigger');
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        const popup = screen.getByRole('dialog');
        expect(popup.previousElementSibling?.previousElementSibling).toHaveAttribute(
          'role',
          'presentation',
        );
      });

      it('should not render an internal backdrop when `false`', async () => {
        const user = userEvent.setup();
        render(DialogRootUpstreamHost, {
          scenario: 'modal-internal-backdrop',
          variant,
          modal: false,
        });

        const trigger = screen.getByTestId('trigger');
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        const popup = screen.getByRole('dialog');
        expect(popup.previousElementSibling?.previousElementSibling).toBe(null);
      });
    });

    it('does not dismiss previous modal dialog when clicking new modal dialog', async () => {
      const user = userEvent.setup();
      render(DialogRootUpstreamHost, { scenario: 'non-nested-chain', variant });

      const trigger = screen.getByRole('button', { name: 'Open base' });
      await user.click(trigger);

      const nestedButton1 = screen.getByRole('button', { name: 'Open nested 1' });
      await user.click(nestedButton1);

      const nestedButton2 = screen.getByRole('button', { name: 'Open nested 2' });
      await user.click(nestedButton2);

      const finalDialog = screen.getByText('Final nested');
      expect(finalDialog).not.toBe(null);
    });

    it('dismisses non-nested dialogs one by one', async () => {
      render(DialogRootUpstreamHost, { scenario: 'non-nested-one-by-one', variant });

      const trigger = screen.getByRole('button', { name: 'Open base' });
      fireEvent.click(trigger);

      const nestedButton1 = screen.getByRole('button', { name: 'Open nested 1' });
      fireEvent.click(nestedButton1);

      const nestedButton2 = screen.getByRole('button', { name: 'Open nested 2' });
      fireEvent.click(nestedButton2);

      const backdrops = Array.from(document.querySelectorAll('[role="presentation"]'));
      fireEvent.click(backdrops[backdrops.length - 1]!);

      await waitFor(() => {
        expect(screen.queryByTestId('level-3')).toBe(null);
      });

      expect(screen.getByTestId('level-2')).toBeInTheDocument();
      expect(screen.getByTestId('level-1')).toBeInTheDocument();

      fireEvent.click(backdrops[backdrops.length - 2]!);

      await waitFor(() => {
        expect(screen.queryByTestId('level-2')).toBe(null);
      });

      expect(screen.getByTestId('level-1')).toBeInTheDocument();

      fireEvent.click(backdrops[backdrops.length - 3]!);

      await waitFor(() => {
        expect(screen.queryByTestId('level-1')).toBe(null);
      });
    });
  });

  it('does not close on a right-button outside press', async () => {
    const handleOpenChange = vi.fn();

    render(DialogRootUpstreamHost, {
      scenario: 'right-button-outside',
      onOpenChange: handleOpenChange,
    });

    fireEvent.pointerDown(screen.getByTestId('outside'), {
      bubbles: true,
      button: 2,
      pointerType: 'mouse',
    });

    await flushMicrotasks();

    expect(screen.getByRole('dialog')).not.toBe(null);
    expect(handleOpenChange.mock.calls.length).toBe(0);
  });

  describe('closed shadow root', () => {
    let host: HTMLElement;
    let shadowRoot: ShadowRoot;
    let mountedInstance: Record<string, any> | null = null;

    beforeEach(() => {
      host = document.body.appendChild(document.createElement('div'));
      shadowRoot = host.attachShadow({ mode: 'closed' });
    });

    afterEach(() => {
      if (mountedInstance) {
        unmount(mountedInstance);
        mountedInstance = null;
      }
      host.remove();
    });

    async function query(testId: string) {
      const selector = `[data-testid="${testId}"]`;
      return waitFor(() => {
        const element = shadowRoot.querySelector(selector) ?? document.querySelector(selector);
        expect(element).not.toBe(null);
        return element as HTMLElement;
      });
    }

    async function click(testId: string) {
      const element = await query(testId);
      const flush = () => flushSync(() => {});
      shadowRoot.addEventListener('click', flush);
      try {
        element.click();
      } finally {
        shadowRoot.removeEventListener('click', flush);
      }
      await flushMicrotasks();
    }

    type PortalContainer = 'shadow root' | 'body' | undefined;
    const resolveContainer = (target: PortalContainer) =>
      target && { 'shadow root': shadowRoot, body: document.body }[target];

    const nestedKinds = [
      { name: 'modal dialog', kind: 'modal-dialog' as const },
      { name: 'non-modal dialog', kind: 'non-modal-dialog' as const },
      { name: 'alert dialog', kind: 'alert-dialog' as const },
    ];

    const portalSetups: Array<{ outer: PortalContainer; nested: PortalContainer }> = [
      { outer: 'shadow root', nested: undefined },
      { outer: 'shadow root', nested: 'shadow root' },
      { outer: 'shadow root', nested: 'body' },
      { outer: undefined, nested: undefined },
      { outer: undefined, nested: 'shadow root' },
    ];

    describe.for(nestedKinds)('nested $name', ({ kind }) => {
      it.for(portalSetups)(
        'keeps the parent open on close (outer: $outer, nested: $nested)',
        async ({ outer, nested }) => {
          const handleOpenChange = vi.fn();

          mountedInstance = mount(DialogRootUpstreamHost, {
            target: shadowRoot as unknown as Element,
            props: {
              scenario: 'closed-shadow-nested',
              nestedKind: kind,
              outerContainer: resolveContainer(outer),
              nestedContainer: resolveContainer(nested),
              onOpenChange: handleOpenChange,
            },
          });

          await click('open-nested');
          await query('nested');

          await click('close-nested');

          expect(await query('outer')).not.toBe(null);
          expect(shadowRoot.querySelector('[data-testid="nested"]')).toBe(null);
          expect(document.querySelector('[data-testid="nested"]')).toBe(null);
          expect(handleOpenChange).not.toHaveBeenCalled();
        },
      );
    });

    it('still dismisses on a press outside the popup', async () => {
      const handleOpenChange = vi.fn();

      mountedInstance = mount(DialogRootUpstreamHost, {
        target: shadowRoot as unknown as Element,
        props: {
          scenario: 'closed-shadow-outside',
          portalContainer: shadowRoot,
          onOpenChange: handleOpenChange,
        },
      });

      await query('outer');
      await click('outside');

      expect(shadowRoot.querySelector('[data-testid="outer"]')).toBe(null);
      expect(handleOpenChange.mock.calls.length).toBe(1);
      expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
    });
  });

  describe('external scroll lock handoff', () => {
    beforeEach(async () => {
      await waitFor(() => {
        expect(SCROLL_LOCKER.restore).toBeNull();
      });
      document.documentElement.removeAttribute('style');
      document.body.removeAttribute('style');
      document.body.removeAttribute('data-scroll-locked');
    });

    afterEach(() => {
      document.documentElement.removeAttribute('style');
      document.body.removeAttribute('style');
      document.body.removeAttribute('data-scroll-locked');
    });

    it('locks immediately when an external <body> lock cannot affect the page', async () => {
      document.documentElement.style.overflowY = 'scroll';
      document.body.style.overflowY = 'hidden';

      render(DialogRootUpstreamHost, { scenario: 'external-body-lock-immediate' });

      await waitFor(() => {
        expect(hasOwnScrollLock(document)).toBe(true);
      });

      fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
      await waitFor(() => {
        expect(hasOwnScrollLock(document)).toBe(false);
      });
    });
  });
});
