import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Collapsible, type CollapsibleRootChangeEventDetails } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { REASONS } from '../../internals/reasons.js';
import CollapsibleRootUpstreamHost from './__fixtures__/CollapsibleRootUpstreamHost.svelte';

const PANEL_CONTENT = 'This is panel content';

describe('<Collapsible.Root />', () => {
  describeConformance(Collapsible.Root, () => ({
    refInstanceof: window.HTMLDivElement,
  }));

  describe('ARIA attributes', () => {
    it('sets ARIA attributes', () => {
      render(CollapsibleRootUpstreamHost, { scenario: 'aria-default' });

      const trigger = screen.getByRole('button');
      const panel = screen.getByTestId('panel');

      expect(trigger).toHaveAttribute('aria-expanded');
      expect(trigger).toHaveAttribute('aria-controls');
      expect(trigger.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
    });

    it('references manual panel id in trigger aria-controls', () => {
      render(CollapsibleRootUpstreamHost, { scenario: 'aria-manual-id' });

      const trigger = screen.getByRole('button');
      const panel = screen.getByTestId('panel');

      expect(trigger).toHaveAttribute('aria-controls', 'custom-panel-id');
      expect(panel).toHaveAttribute('id', 'custom-panel-id');
    });

    it('unregisters and restores the generated panel id when the panel remounts', async () => {
      const { rerender } = render(CollapsibleRootUpstreamHost, {
        scenario: 'aria-panel-remount',
        panelMounted: true,
      });
      const trigger = screen.getByRole('button');

      await rerender({ scenario: 'aria-panel-remount', panelMounted: false });
      expect(trigger).not.toHaveAttribute('aria-controls');

      await rerender({ scenario: 'aria-panel-remount', panelMounted: true });
      expect(trigger).toHaveAttribute('aria-controls', screen.getByTestId('panel').id);
    });
  });

  describe('collapsible status', () => {
    it('disabled status', () => {
      render(CollapsibleRootUpstreamHost, { scenario: 'disabled' });

      const trigger = screen.getByRole('button');
      expect(trigger).toHaveAttribute('data-disabled');
    });

    it('does not toggle or call onOpenChange when clicked while disabled', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();

      render(CollapsibleRootUpstreamHost, {
        scenario: 'disabled-click',
        onOpenChange: handleOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await user.click(trigger);

      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
    });
  });

  describe('BaseUIChangeEventDetails', () => {
    it('calls onOpenChange with eventDetails', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();

      render(CollapsibleRootUpstreamHost, {
        scenario: 'event-details',
        onOpenChange: handleOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await user.click(trigger);

      expect(handleOpenChange.mock.calls.length).toBe(1);
      const [openArg, details] = handleOpenChange.mock.calls[0] as [boolean, any];
      expect(openArg).toBe(true);
      expect(details).not.toBe(undefined);
      expect(details.reason).toBe(REASONS.triggerPress);
      expect(details.event).toBeInstanceOf(MouseEvent);
      expect(details.isCanceled).toBe(false);
      expect(typeof details.cancel).toBe('function');
      expect(typeof details.allowPropagation).toBe('function');
    });

    it('eventDetails.cancel() prevents opening while uncontrolled', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn(
        (_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(CollapsibleRootUpstreamHost, {
        scenario: 'cancel-open',
        onOpenChange: handleOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await user.click(trigger);

      expect(handleOpenChange).toHaveBeenCalledOnce();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
    });

    it('eventDetails.cancel() prevents closing while uncontrolled', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn(
        (_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(CollapsibleRootUpstreamHost, {
        scenario: 'cancel-close',
        onOpenChange: handleOpenChange,
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await user.click(trigger);

      expect(handleOpenChange).toHaveBeenCalledOnce();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
    });
  });

  describe('state callbacks', () => {
    it('passes state to className and style callbacks', async () => {
      const user = userEvent.setup();
      render(CollapsibleRootUpstreamHost, { scenario: 'state-callbacks' });

      const root = screen.getByTestId('root');
      const trigger = screen.getByRole('button', { name: 'Trigger' });
      const panel = screen.getByTestId('panel');

      expect(root).toHaveClass('root-closed');
      expect(root).toHaveStyle({ opacity: '0.5' });
      expect(trigger).toHaveClass('trigger-closed');
      expect(trigger).toHaveStyle({ opacity: '0.5' });
      expect(panel).toHaveClass('panel-closed');
      expect(panel).toHaveStyle({ opacity: '0.5' });

      await user.click(trigger);

      expect(root).toHaveClass('root-open');
      expect(root).toHaveStyle({ opacity: '1' });
      expect(trigger).toHaveClass('trigger-open');
      expect(trigger).toHaveStyle({ opacity: '1' });
      expect(panel).toHaveClass('panel-open');
      expect(panel).toHaveStyle({ opacity: '1' });
    });
  });
});
