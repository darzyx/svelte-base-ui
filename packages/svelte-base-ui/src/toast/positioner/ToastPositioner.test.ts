import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastPositionerHost from '../__fixtures__/ToastPositionerHost.svelte';

const toast = {
  id: 'test',
  title: 'Toast title',
};

describe('<Toast.Positioner />', () => {
  describeConformance(Toast.Positioner, () => ({
    refInstanceof: HTMLDivElement,
    componentProps: { toast },
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'provider' },
  }));

  it('falls back to the viewport when no anchor is provided', async () => {
    const user = userEvent.setup();
    render(ToastPositionerHost, {
      mode: 'unanchored',
      addOptions: { id: 'unanchored' },
    });

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    const positioner = screen.getByTestId('unanchored');
    expect(positioner).toHaveAttribute('data-side', 'top');
    expect(positioner).toHaveAttribute('data-align', 'center');
    expect(positioner).toHaveTextContent('title');
  });

  it('lets positioner props override the ones carried on the toast', async () => {
    const user = userEvent.setup();
    render(ToastPositionerHost, {
      mode: 'override',
      addOptions: { positionerProps: { side: 'bottom', align: 'end' } },
    });

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    const positioner = screen.getByTestId('positioner');
    expect(positioner).toHaveAttribute('data-side', 'left');
    expect(positioner).toHaveAttribute('data-align', 'end');
  });

  describe('--toast-index', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('keeps the DOM index while a toast animates out', async () => {
      vi.useFakeTimers();
      const manager = Toast.createToastManager();

      render(ToastPositionerHost, {
        mode: 'index',
        toastManager: manager,
        timeout: 0,
      });

      manager.add({ id: 'oldest', title: 'oldest' });
      await tick();
      manager.add({ id: 'newest', title: 'newest' });
      await tick();

      const newest = screen.getByTestId('newest');
      const oldest = screen.getByTestId('oldest');

      expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
      expect(oldest.style.getPropertyValue('--toast-index')).toBe('1');

      // Simulate an active exit animation so the ending toast remains mounted during transition
      let resolveAnim!: () => void;
      const animPromise = new Promise<void>((r) => {
        resolveAnim = r;
      });
      const rootEl = newest.querySelector('[role="dialog"]') as HTMLElement;
      rootEl.getAnimations = () =>
        [{ finished: animPromise, effect: { getTiming: () => ({ iterations: 1 }) } }] as any;

      manager.close('newest');
      await tick();

      expect(newest.style.getPropertyValue('--toast-index')).toBe('0');
      expect(oldest.style.getPropertyValue('--toast-index')).toBe('0');

      resolveAnim();
    });
  });

  it('throws a descriptive error when rendered outside <Toast.Provider>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(ToastPositionerHost, { mode: 'outside-provider' })).toThrow(
        'Base UI: useToastManager must be used within <Toast.Provider>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
