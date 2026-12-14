import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tooltip } from '../index.js';
import { describeDetachedTriggersConformance } from '../../test/detachedTriggersConformanceTests.js';
import TooltipDetachedHost from './__fixtures__/TooltipDetachedHost.svelte';

describe('<Tooltip.Root /> detached triggers', () => {
  describeDetachedTriggersConformance({
    kind: 'tooltip',
    openInteraction: 'hover',
    ariaExpanded: false,
    throwOnMissingTrigger: true,
  });

  describe('does not re-render inactive triggers', () => {
    function renderTooltip() {
      const handle = Tooltip.createHandle();
      const bystander = { renders: 0 };

      render(TooltipDetachedHost, {
        scenario: 'bystander',
        handle,
        onBystanderState: () => {
          bystander.renders += 1;
        },
      });

      bystander.renders = 0;
      return {
        handle,
        bystander,
        trigger1: screen.getByRole('button', { name: 'Trigger 1' }),
        trigger2: screen.getByRole('button', { name: 'Trigger 2' }),
      };
    }

    async function expectOpenedBy(trigger: HTMLElement) {
      expect(await screen.findByTestId('popup')).not.toBe(null);
      await waitFor(() => {
        expect(trigger).toHaveAttribute('data-popup-open');
      });
    }

    async function expectClosed(trigger: HTMLElement) {
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
      expect(trigger).not.toHaveAttribute('data-popup-open');
    }

    it('when opened and closed imperatively', async () => {
      const { handle, bystander, trigger1 } = renderTooltip();

      async function openAndClose() {
        handle.open('trigger-1');
        await tick();
        await expectOpenedBy(trigger1);
        handle.close();
        await tick();
        await expectClosed(trigger1);
      }

      await openAndClose();
      await openAndClose();
      expect(bystander.renders).toBe(0);
    });

    it('when the popup moves to another trigger', async () => {
      const { handle, bystander, trigger1, trigger2 } = renderTooltip();

      handle.open('trigger-1');
      await tick();
      await expectOpenedBy(trigger1);
      handle.open('trigger-2');
      await tick();
      await expectOpenedBy(trigger2);
      expect(trigger1).not.toHaveAttribute('data-popup-open');
      handle.close();
      await tick();
      await expectClosed(trigger2);

      expect(bystander.renders).toBe(0);
    });

    it('when focus opens and closes the popup', async () => {
      const { bystander, trigger1 } = renderTooltip();

      async function openAndClose() {
        trigger1.focus();
        await tick();
        await expectOpenedBy(trigger1);
        trigger1.blur();
        await tick();
        await expectClosed(trigger1);
      }

      await openAndClose();
      await openAndClose();
      expect(bystander.renders).toBe(0);
    });

    it('when hover opens and closes the popup', async () => {
      const { bystander, trigger1, trigger2 } = renderTooltip();

      await fireEvent.mouseEnter(trigger1);
      await fireEvent.mouseMove(trigger1);
      await expectOpenedBy(trigger1);
      await fireEvent.mouseLeave(trigger1);
      await fireEvent.mouseEnter(trigger2);
      await fireEvent.mouseMove(trigger2);
      await expectOpenedBy(trigger2);
      await fireEvent.mouseLeave(trigger2);
      await expectClosed(trigger2);

      expect(bystander.renders).toBe(0);
    });
  });

  it('closes a cursor-tracking tooltip when an inactive trigger is pressed', async () => {
    const handle = Tooltip.createHandle();

    render(TooltipDetachedHost, {
      scenario: 'track-cursor-inactive-press',
      handle,
    });

    handle.open('trigger-1');
    await tick();
    expect(await screen.findByTestId('popup')).not.toBe(null);

    const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
    await fireEvent.pointerDown(trigger2, { pointerType: 'touch' });
    await fireEvent.click(trigger2);

    await waitFor(() => {
      expect(screen.queryByTestId('popup')).toBe(null);
    });
  });
});
