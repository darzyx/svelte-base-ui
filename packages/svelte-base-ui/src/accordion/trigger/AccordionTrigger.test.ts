import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Accordion } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import AccordionItemWrapper from '../__fixtures__/AccordionItemWrapper.svelte';
import AccordionTriggerUpstreamHost from './__fixtures__/AccordionTriggerUpstreamHost.svelte';

describe('<Accordion.Trigger />', () => {
  describeConformance(Accordion.Trigger, () => ({
    wrapper: AccordionItemWrapper,
    refInstanceof: window.HTMLButtonElement,
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('renders the disabled attribute when disabled', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'disabled' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toBeDisabled();
    expect(trigger).not.toHaveAttribute('aria-disabled');
  });

  it('adds data-disabled when only the trigger is disabled', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'trigger-disabled-only' });

    expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute('data-disabled');
  });

  it('removes a disabled non-native trigger from the tab order', async () => {
    const user = userEvent.setup();
    render(AccordionTriggerUpstreamHost, { scenario: 'disabled-non-native' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    expect(trigger).toHaveAttribute('tabindex', '-1');
    expect(trigger).not.toHaveAttribute('disabled');

    await user.keyboard('[Tab]');
    expect(trigger).not.toHaveFocus();
  });

  it('keeps a non-native trigger tabbable', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'non-native-tabbable' });

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    expect(trigger).toHaveAttribute('tabindex', '0');
  });

  it('does not render the root value as data-value', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'no-data-value' });

    const triggers = screen.getAllByRole('button');
    expect(triggers[0]).not.toHaveAttribute('data-value');
    expect(triggers[1]).not.toHaveAttribute('data-value');
  });

  it('renders data-index on every trigger including the first', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'data-index' });

    const triggers = screen.getAllByRole('button');
    expect(triggers[0]).toHaveAttribute('data-index', '0');
    expect(triggers[1]).toHaveAttribute('data-index', '1');
  });

  it('keeps data-panel-open instead of data-open', () => {
    render(AccordionTriggerUpstreamHost, { scenario: 'data-panel-open' });

    const trigger = screen.getByRole('button', { name: 'header a' });
    expect(trigger).toHaveAttribute('data-panel-open');
    expect(trigger).not.toHaveAttribute('data-open');
  });

  describe('prop: id', () => {
    it('labels the panel with a custom id', () => {
      render(AccordionTriggerUpstreamHost, { scenario: 'custom-id', triggerId: 'custom' });

      expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute('id', 'custom');
      expect(screen.getByText('Panel')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when given an empty id', async () => {
      const { rerender } = render(AccordionTriggerUpstreamHost, {
        scenario: 'custom-id',
        triggerId: '',
      });

      expect(screen.getByRole('button', { name: 'Trigger' })).not.toHaveAttribute('id');
      expect(screen.getByText('Panel')).not.toHaveAttribute('aria-labelledby');

      await rerender({ scenario: 'custom-id', triggerId: undefined });

      const generatedId = screen.getByRole('button', { name: 'Trigger' }).getAttribute('id');
      expect(generatedId).toBeTruthy();
      expect(screen.getByText('Panel')).toHaveAttribute('aria-labelledby', generatedId!);
    });
  });
});
