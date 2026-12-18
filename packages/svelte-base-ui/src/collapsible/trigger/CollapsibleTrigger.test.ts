import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Collapsible } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import CollapsibleTriggerUpstreamHost from './__fixtures__/CollapsibleTriggerUpstreamHost.svelte';

describe('<Collapsible.Trigger />', () => {
  it('throws when rendered outside a Collapsible.Root', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(Collapsible.Trigger)).toThrow(
        'Base UI: CollapsibleRootContext is missing. Collapsible parts must be placed within <Collapsible.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describeConformance(Collapsible.Trigger, () => ({
    wrapper: Collapsible.Root,
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('renders the disabled attribute when disabled', () => {
    render(CollapsibleTriggerUpstreamHost, { scenario: 'disabled' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toBeDisabled();
    expect(trigger).not.toHaveAttribute('aria-disabled');
  });

  it('stays disabled when the root is disabled and `disabled={false}` is passed', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(CollapsibleTriggerUpstreamHost, {
      scenario: 'root-disabled-trigger-false',
      onOpenChange,
    });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toBeDisabled();

    await user.click(trigger);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('adds data-disabled when only the trigger is disabled', () => {
    render(CollapsibleTriggerUpstreamHost, { scenario: 'trigger-disabled-only' });

    expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute('data-disabled');
  });

  it('removes a disabled non-native trigger from the tab order', async () => {
    const user = userEvent.setup();
    render(CollapsibleTriggerUpstreamHost, { scenario: 'disabled-non-native' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    expect(trigger).toHaveAttribute('tabindex', '-1');
    expect(trigger).not.toHaveAttribute('disabled');

    await user.keyboard('[Tab]');
    expect(trigger).not.toHaveFocus();
  });

  it('forwards the id prop', () => {
    render(CollapsibleTriggerUpstreamHost, { scenario: 'custom-id' });

    expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute(
      'id',
      'custom-trigger-id',
    );
  });
});
