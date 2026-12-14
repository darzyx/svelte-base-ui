import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastContentHost from '../__fixtures__/ToastContentHost.svelte';

describe('<Toast.Content />', () => {
  describeConformance(Toast.Content, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('marks content behind the frontmost toast with data-behind', async () => {
    render(ToastContentHost);

    const addButton = screen.getByRole('button', { name: 'add' });
    await fireEvent.click(addButton);
    await fireEvent.click(addButton);
    await tick();

    expect(screen.getByTestId('content-toast-2')).not.toHaveAttribute('data-behind');
    expect(screen.getByTestId('content-toast-1')).toHaveAttribute('data-behind');
  });

  it('reflects the expanded state when the viewport is hovered', async () => {
    render(ToastContentHost);

    await fireEvent.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    const content = screen.getByTestId('content-toast-1');
    expect(content).not.toHaveAttribute('data-expanded');

    await fireEvent.mouseEnter(screen.getByTestId('viewport'));
    await tick();
    expect(content).toHaveAttribute('data-expanded');
  });
});
