import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastActionHost from '../__fixtures__/ToastActionHost.svelte';

describe('<Toast.Action />', () => {
  describeConformance(Toast.Action, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('performs an action when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(ToastActionHost, {
      mode: 'manager',
      addOptions: {
        title: 'title',
        actionProps: {
          children: 'action',
          onclick: onClick,
        },
      },
    });

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();
    expect(onClick).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('action'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('forwards actionProps to the button', async () => {
    const user = userEvent.setup();
    render(ToastActionHost, { mode: 'manager' });

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    await tick();

    expect(screen.getByTestId('action').id).toBe('action');
  });

  it('does not render if it has no children', async () => {
    const user = userEvent.setup();
    render(ToastActionHost, {
      mode: 'manager',
      addOptions: {
        actionProps: {
          children: undefined,
        },
      },
    });

    const button = screen.getByRole('button', { name: 'add' });
    await user.click(button);
    await tick();

    const actionElement = screen.queryByTestId('action');
    expect(actionElement).toBe(null);
  });

  it('does not render a childless render prop when there is no action content', async () => {
    render(ToastActionHost, { mode: 'render-empty' });
    expect(screen.queryByTestId('action-render')).toBe(null);
  });

  it('renders the toast action content through a childless render prop', async () => {
    render(ToastActionHost, {
      mode: 'render-with-content',
      toast: { id: 'test', actionProps: { children: 'Undo' } },
    });
    expect(screen.getByText('Undo')).not.toBe(null);
  });
});
