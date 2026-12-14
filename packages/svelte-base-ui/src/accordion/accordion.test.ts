import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { Accordion } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { renderAndHydrate } from '../test/hydrate.js';
import AccordionTestHost from './__fixtures__/AccordionTestHost.svelte';

describe('<Accordion />', () => {
  describeConformance(Accordion.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Accordion.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Accordion.Root,
    componentProps: { value: 'a' },
    renderTag: 'div',
  }));

  it('expands single item by default, wires trigger/panel ARIA, and supports multiple mode', async () => {
    const onValueChange = vi.fn();
    const { getByTestId, queryByTestId, unmount } = render(AccordionTestHost, {
      defaultValue: ['one'],
      onValueChange,
    });

    const t1 = getByTestId('trigger-1');
    const t2 = getByTestId('trigger-2');
    const p1 = getByTestId('panel-1');

    expect(t1).toHaveAttribute('aria-expanded', 'true');
    expect(t1).toHaveAttribute('aria-controls', p1.id);
    expect(p1).toHaveAttribute('role', 'region');
    expect(p1).toHaveAttribute('aria-labelledby', t1.id);
    expect(queryByTestId('panel-2')).toBeNull();

    // Single mode closes 'one' when opening 'two'
    await fireEvent.click(t2);
    expect(onValueChange).toHaveBeenLastCalledWith(['two'], expect.any(Object));
    expect(t1).toHaveAttribute('aria-expanded', 'false');
    expect(t2).toHaveAttribute('aria-expanded', 'true');
    expect(queryByTestId('panel-1')).toBeNull();
    expect(getByTestId('panel-2')).toBeInTheDocument();
    unmount();

    // Multiple mode keeps both open
    const r2 = render(AccordionTestHost, {
      defaultValue: ['one'],
      multiple: true,
    });
    await fireEvent.click(r2.getByTestId('trigger-2'));
    expect(r2.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'true');
    expect(r2.getByTestId('trigger-2')).toHaveAttribute('aria-expanded', 'true');
    expect(r2.getByTestId('panel-1')).toBeInTheDocument();
    expect(r2.getByTestId('panel-2')).toBeInTheDocument();
  });

  it('hydrates full Accordion tree cleanly from SSR', async () => {
    const result = await renderAndHydrate({
      component: AccordionTestHost,
      props: { defaultValue: ['one'] },
    });
    result.cleanup();
  });

  it('honors onValueChange cancel() and closes active panel on second click in single mode', async () => {
    let cancel = true;
    const onValueChange = vi.fn((_val: unknown, details: { cancel: () => void }) => {
      if (cancel) details.cancel();
    });
    const { getByTestId, queryByTestId } = render(AccordionTestHost, {
      defaultValue: ['one'],
      onValueChange,
    });

    const t1 = getByTestId('trigger-1');
    await fireEvent.click(t1);
    expect(t1).toHaveAttribute('aria-expanded', 'true');

    cancel = false;
    await fireEvent.click(t1);
    expect(t1).toHaveAttribute('aria-expanded', 'false');
    expect(queryByTestId('panel-1')).toBeNull();
  });

  describe('deep behavioral parity', () => {
    it('assigns sequential data-index attributes and preserves standard Tab focus order per APG v1.9.0', async () => {
      const { getByTestId } = render(AccordionTestHost, { orientation: 'horizontal' });
      const item1 = getByTestId('item-1');
      const item2 = getByTestId('item-2');
      const item3 = getByTestId('item-3');
      const t1 = getByTestId('trigger-1');
      const t2 = getByTestId('trigger-2');
      const t3 = getByTestId('trigger-3');

      expect(item1).toHaveAttribute('data-index', '0');
      expect(item2).toHaveAttribute('data-index', '1');
      expect(item3).toHaveAttribute('data-index', '2');
      expect(t1).toHaveAttribute('data-orientation', 'horizontal');
      expect(t1).toHaveAttribute('tabindex', '0');
      expect(t2).toHaveAttribute('tabindex', '0');
      expect(t3).toHaveAttribute('tabindex', '0');
    });

    it('blocks toggling when Root or Item is disabled and supports keepMounted + hiddenUntilFound', async () => {
      const { getByTestId, unmount } = render(AccordionTestHost, { disableTwo: true });
      const t2 = getByTestId('trigger-2');
      expect(t2).toBeDisabled();
      await fireEvent.click(t2);
      expect(t2).toHaveAttribute('aria-expanded', 'false');
      unmount();

      const rDis = render(AccordionTestHost, { disabled: true });
      expect(rDis.getByTestId('trigger-1')).toBeDisabled();
      expect(rDis.getByTestId('trigger-3')).toBeDisabled();
      rDis.unmount();

      const rKeep = render(AccordionTestHost, { keepMounted: true, hiddenUntilFound: true });
      const p1 = rKeep.getByTestId('panel-1');
      expect(p1).toHaveAttribute('hidden', 'until-found');
      await fireEvent(p1, new Event('beforematch'));
      expect(rKeep.getByTestId('trigger-1')).toHaveAttribute('aria-expanded', 'true');
    });
  });
});
