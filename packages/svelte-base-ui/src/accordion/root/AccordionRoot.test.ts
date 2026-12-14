import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { flushSync, hydrate, unmount } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Accordion } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { getSvelteComponentFilename } from '../../test/hydrate.js';
import AccordionRootUpstreamHost from './__fixtures__/AccordionRootUpstreamHost.svelte';

const PANEL_CONTENT_1 = 'Panel contents 1';
const PANEL_CONTENT_2 = 'Panel contents 2';

let ssrServerPromise: Promise<ViteDevServer> | null = null;
function getSsrServer(): Promise<ViteDevServer> {
  if (!ssrServerPromise) {
    ssrServerPromise = createServer({
      root: process.cwd(),
      cacheDir: path.join(
        os.tmpdir(),
        `svelte-base-ui-accordion-ssr-${process.pid}-${Math.random().toString(36).slice(2)}`,
      ),
      configFile: false,
      appType: 'custom',
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, hmr: false },
      optimizeDeps: { noDiscovery: true },
      ssr: { external: true, optimizeDeps: { noDiscovery: true } },
      plugins: [svelte({ compilerOptions: { hmr: false } })],
    });
  }
  return ssrServerPromise;
}

describe('<Accordion.Root />', () => {
  describeConformance(Accordion.Root, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  it('warns when hiddenUntilFound overrides keepMounted={false}', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(AccordionRootUpstreamHost, { scenario: 'warn-hidden-until-found' });

      expect(warnSpy).toHaveBeenCalledWith(
        'Base UI: The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.',
      );
      expect(screen.getByText('Panel').getAttribute('hidden')).toBe('until-found');
    } finally {
      warnSpy.mockRestore();
    }
  });

  describe('ARIA attributes', () => {
    it('renders correct ARIA attributes', () => {
      render(AccordionRootUpstreamHost, { scenario: 'aria-default' });

      const trigger = screen.getByRole('button');
      const panel = screen.queryByText(PANEL_CONTENT_1) as HTMLElement;

      expect(trigger).toHaveAttribute('aria-controls');
      expect(panel.getAttribute('id')).toBe(trigger.getAttribute('aria-controls'));
      expect(panel).toHaveAttribute('role', 'region');
      expect(trigger.getAttribute('id')).toBe(panel.getAttribute('aria-labelledby'));
    });

    it('references manual panel id in trigger aria-controls', () => {
      render(AccordionRootUpstreamHost, { scenario: 'aria-manual-panel-id' });

      const trigger = screen.getByRole('button');
      const panel = screen.queryByText(PANEL_CONTENT_1) as HTMLElement;

      expect(trigger).toHaveAttribute('aria-controls', 'custom-panel-id');
      expect(panel).toHaveAttribute('id', 'custom-panel-id');
    });

    it('references manual trigger id in panel aria-labelledby', () => {
      render(AccordionRootUpstreamHost, { scenario: 'aria-manual-trigger-id' });

      const panel = screen.getByText(PANEL_CONTENT_1);
      expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id');
    });

    it('updates panel labeling when a manual trigger id is added or changed', async () => {
      const user = userEvent.setup();
      render(AccordionRootUpstreamHost, { scenario: 'aria-update-trigger-id' });

      const trigger = screen.getByRole('button', { name: 'Trigger 1' });
      const panel = screen.getByText(PANEL_CONTENT_1);

      expect(trigger).toHaveAttribute('id');
      expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

      await user.click(screen.getByRole('button', { name: 'Set id 1' }));

      await waitFor(() => {
        expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-1');
      });
      expect(trigger).toHaveAttribute('id', 'custom-trigger-id-1');

      await user.click(screen.getByRole('button', { name: 'Set id 2' }));

      await waitFor(() => {
        expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id-2');
      });
      expect(trigger).toHaveAttribute('id', 'custom-trigger-id-2');
    });

    it('restores panel labeling when a manual trigger id is removed', async () => {
      const user = userEvent.setup();
      render(AccordionRootUpstreamHost, { scenario: 'aria-remove-trigger-id' });

      const trigger = screen.getByRole('button', { name: 'Trigger 1' });
      const panel = screen.getByText(PANEL_CONTENT_1);

      expect(panel).toHaveAttribute('aria-labelledby', 'custom-trigger-id');

      await user.click(screen.getByRole('button', { name: 'Remove id' }));

      await waitFor(() => {
        const labelledby = panel.getAttribute('aria-labelledby');
        expect(labelledby).toBeTruthy();
        expect(labelledby).not.toBe('custom-trigger-id');
      });
      expect(trigger).toHaveAttribute('id', panel.getAttribute('aria-labelledby'));
    });

    it('unregisters generated part ids when the trigger or panel unmounts', async () => {
      const { rerender } = render(AccordionRootUpstreamHost, {
        scenario: 'aria-unmount-parts',
        parts: 'both',
      });

      await rerender({ scenario: 'aria-unmount-parts', parts: 'panel' });
      expect(screen.getByText(PANEL_CONTENT_1)).not.toHaveAttribute('aria-labelledby');

      await rerender({ scenario: 'aria-unmount-parts', parts: 'both' });
      let trigger = screen.getByRole('button', { name: 'Trigger 1' });
      let panel = screen.getByText(PANEL_CONTENT_1);
      expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

      await rerender({ scenario: 'aria-unmount-parts', parts: 'trigger' });
      expect(screen.getByRole('button', { name: 'Trigger 1' })).not.toHaveAttribute(
        'aria-controls',
      );

      await rerender({ scenario: 'aria-unmount-parts', parts: 'both' });
      trigger = screen.getByRole('button', { name: 'Trigger 1' });
      panel = screen.getByText(PANEL_CONTENT_1);
      expect(trigger).toHaveAttribute('aria-controls', panel.id);
    });

    it('preserves generated part associations during hydration', async () => {
      const filename = getSvelteComponentFilename(AccordionRootUpstreamHost)!;
      const server = await getSsrServer();
      const [{ render: ssrRender }, ssrMod] = await Promise.all([
        server.ssrLoadModule('svelte/server'),
        server.ssrLoadModule(filename),
      ]);

      const props = { scenario: 'aria-default' as const };
      const rendered = ssrRender(ssrMod.default, { props });
      const container = document.createElement('div');
      container.innerHTML = rendered.body;
      document.body.appendChild(container);

      let trigger = screen.getByRole('button', { name: 'Trigger 1' });
      let panel = screen.getByText(PANEL_CONTENT_1);
      expect(trigger).toHaveAttribute('aria-controls', panel.id);
      expect(panel).toHaveAttribute('aria-labelledby', trigger.id);

      const instance = hydrate(AccordionRootUpstreamHost, { target: container, props });
      flushSync();
      try {
        trigger = screen.getByRole('button', { name: 'Trigger 1' });
        panel = screen.getByText(PANEL_CONTENT_1);
        expect(trigger).toHaveAttribute('aria-controls', panel.id);
        expect(panel).toHaveAttribute('aria-labelledby', trigger.id);
      } finally {
        void unmount(instance);
        container.remove();
      }
    });
  });

  describe('uncontrolled', () => {
    describe('prop: defaultValue', () => {
      it('custom item value', () => {
        render(AccordionRootUpstreamHost, { scenario: 'uncontrolled-custom-value' });

        expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
        expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
        expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
        expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
      });
    });
  });

  describe('controlled', () => {
    describe('prop: value', () => {
      it('custom item value', () => {
        render(AccordionRootUpstreamHost, { scenario: 'controlled-custom-value' });

        expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
        expect(screen.queryByText(PANEL_CONTENT_1)).toBeVisible();
        expect(screen.queryByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
        expect(screen.queryByText(PANEL_CONTENT_2)).toBe(null);
      });
    });
  });

  describe('prop: disabled', () => {
    it('can disable the whole accordion', () => {
      render(AccordionRootUpstreamHost, { scenario: 'disabled-whole' });

      const item1 = screen.getByTestId('item1');
      const panel1 = screen.queryByText(PANEL_CONTENT_1);
      const [header1, header2] = screen.getAllByRole('heading');
      const [trigger1, trigger2] = screen.getAllByRole('button');
      const item2 = screen.getByTestId('item2');

      [item1, header1, trigger1, panel1, item2, header2, trigger2].forEach((element) => {
        expect(element).toHaveAttribute('data-disabled');
      });
    });

    it('can disable one accordion item', () => {
      render(AccordionRootUpstreamHost, { scenario: 'disabled-one' });

      const item1 = screen.getByTestId('item1');
      const panel1 = screen.queryByText(PANEL_CONTENT_1);
      const [header1, header2] = screen.getAllByRole('heading');
      const [trigger1, trigger2] = screen.getAllByRole('button');
      const item2 = screen.getByTestId('item2');

      [item1, header1, trigger1, panel1].forEach((element) => {
        expect(element).toHaveAttribute('data-disabled');
      });
      [item2, header2, trigger2].forEach((element) => {
        expect(element).not.toHaveAttribute('data-disabled');
      });
    });

    it.each(['root', 'item'] as const)(
      'does not toggle or fire callbacks when the %s is disabled',
      async (disabledPart) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onOpenChange = vi.fn();

        render(AccordionRootUpstreamHost, {
          scenario: 'disabled-no-toggle',
          disabledPart,
          onValueChange,
          onOpenChange,
        });

        const [trigger1] = screen.getAllByRole('button');

        await user.pointer({ keys: '[MouseLeft]', target: trigger1 });
        trigger1.focus();
        await user.keyboard('[Space]');
        await user.keyboard('[Enter]');

        expect(trigger1).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
        expect(onValueChange.mock.calls.length).toBe(0);
        expect(onOpenChange.mock.calls.length).toBe(0);
      },
    );
  });

  it('allows onMouseUp to call preventBaseUIHandler on the trigger', () => {
    render(AccordionRootUpstreamHost, { scenario: 'mouseup-prevent' });

    const trigger = screen.getByRole('button', { name: 'Trigger 1' });
    expect(() => fireEvent.mouseUp(trigger)).not.toThrow();
  });

  describe('keyboard activation timing', () => {
    it.each([
      { triggerKind: 'interactive', isNativeButton: true },
      { triggerKind: 'non-interactive', isNativeButton: false },
    ])(
      'opens and closes on Space keyup when rendering $triggerKind triggers',
      async ({ isNativeButton }) => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();

        render(AccordionRootUpstreamHost, {
          scenario: 'keyboard-timing',
          isNativeButton,
          onOpenChange,
        });

        const trigger = screen.getByRole('button');

        await user.keyboard('[Tab]');
        expect(trigger).toHaveFocus();

        await user.keyboard('[Space>]');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
        expect(onOpenChange).not.toHaveBeenCalled();

        await user.keyboard('[/Space]');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(PANEL_CONTENT_1)).toBeInTheDocument();
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());

        await user.keyboard('[Space>]');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(PANEL_CONTENT_1)).toBeInTheDocument();
        expect(onOpenChange).toHaveBeenCalledTimes(1);

        await user.keyboard('[/Space]');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText(PANEL_CONTENT_1)).not.toBeInTheDocument();
        expect(onOpenChange).toHaveBeenCalledTimes(2);
        expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
      },
    );
  });

  describe('BaseUIChangeEventDetails', () => {
    it('onOpenChange cancel() prevents opening while uncontrolled', async () => {
      const onValueChange = vi.fn();

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-item-open-uncontrolled',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
      expect(onValueChange.mock.calls.length).toBe(0);
    });

    it('onValueChange cancel() prevents opening while uncontrolled', async () => {
      const onValueChange = vi.fn((_value, eventDetails) => {
        eventDetails.cancel();
      });

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-root-open-uncontrolled',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
      expect(onValueChange.mock.calls.length).toBe(1);
    });

    it('onValueChange cancel() prevents closing while uncontrolled', async () => {
      const onValueChange = vi.fn((_value, eventDetails) => {
        eventDetails.cancel();
      });

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-root-close-uncontrolled',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText(PANEL_CONTENT_1)).toHaveAttribute('data-open');
      expect(onValueChange).toHaveBeenCalledOnce();
      expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
    });

    it('onOpenChange cancel() prevents onValueChange while controlled', async () => {
      const onValueChange = vi.fn();

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-item-open-controlled',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
      expect(onValueChange.mock.calls.length).toBe(0);
    });

    it('onValueChange cancel() prevents opening while controlled', async () => {
      const onValueChange = vi.fn();

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-root-open-controlled',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
      expect(onValueChange.mock.calls.length).toBe(1);
    });

    it('onValueChange cancel() prevents opening while multiple', async () => {
      const onValueChange = vi.fn((_value, eventDetails) => {
        eventDetails.cancel();
      });

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-root-open-multiple',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT_1)).toBe(null);
      expect(onValueChange.mock.calls.length).toBe(1);
    });

    it('onValueChange cancel() prevents closing while multiple', async () => {
      const onValueChange = vi.fn((_value, eventDetails) => {
        eventDetails.cancel();
      });

      render(AccordionRootUpstreamHost, {
        scenario: 'cancel-root-close-multiple',
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
      expect(onValueChange.mock.calls.length).toBe(1);
    });

    it('keeps an array item value intact while multiple', async () => {
      const itemValue = ['section', 'details'];
      const onValueChange = vi.fn();

      render(AccordionRootUpstreamHost, {
        scenario: 'array-item-value',
        itemValue,
        onValueChange,
      });

      const trigger = screen.getByRole('button');
      await fireEvent.click(trigger);

      expect(onValueChange.mock.calls[0][0]).toEqual([itemValue]);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByText(PANEL_CONTENT_1)).not.toBe(null);
    });
  });
});
