import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Drawer } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('<Drawer />', () => {
  describeConformance(Drawer.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Drawer.Root,
    isButtonLike: true,
  }));

  it('opens Drawer, sets swipe direction attribute, and closes via Close button', async () => {
    const { getByTestId, queryByTestId } = render(Tier3Host, { mode: 'drawer' });

    await fireEvent.click(getByTestId('drawer-trigger'));
    await tick();

    const popup = getByTestId('drawer-popup');
    expect(popup).toHaveAttribute('role', 'dialog');
    expect(popup).toHaveAttribute('data-swipe-direction', 'down');

    await fireEvent.click(getByTestId('drawer-close'));
    await tick();
    expect(queryByTestId('drawer-popup')).toBeNull();
  });
});
