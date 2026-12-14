import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Toast } from './index.js';
import type { ToastObject } from './types.js';
import ToastManagerHost from './__fixtures__/ToastManagerHost.svelte';

describe('createToastManager', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('add', () => {
    it('adds a toast', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastManager.add({ title: 'title' });
            },
          },
        ],
      });

      expect(screen.queryByTestId('title')).toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.queryByTestId('title')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(5000);
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('returns a toast id', () => {
      const toastManager = Toast.createToastManager();
      const toastId = toastManager.add({ title: 'title' });
      expect(toastId).toBeTypeOf('string');
    });

    it('upserts a toast when adding with an existing id', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let firstToastId = '';
      let secondToastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              firstToastId = toastManager.add({
                id: 'save',
                title: 'Saving…',
                timeout: 1000,
              });
            },
          },
          {
            label: 'upsert',
            onclick: () => {
              secondToastId = toastManager.add({
                id: 'save',
                title: 'Saved',
                timeout: 1000,
              });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.getByTestId('title')).toHaveTextContent('Saving…');
      expect(screen.queryAllByTestId('root')).toHaveLength(1);

      await vi.advanceTimersByTimeAsync(900);
      await tick();

      await fireEvent.click(screen.getByRole('button', { name: 'upsert' }));
      await tick();

      expect(firstToastId).toBe('save');
      expect(secondToastId).toBe(firstToastId);
      expect(screen.getByTestId('title')).toHaveTextContent('Saved');
      expect(screen.queryAllByTestId('root')).toHaveLength(1);

      await vi.advanceTimersByTimeAsync(200);
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(800);
      await tick();
      expect(screen.queryByTestId('title')).toBe(null);
    });
  });

  describe('promise', () => {
    it('adds a toast with the loading state that is updated with the success state', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastManager.promise(
                new Promise((resolve) => {
                  setTimeout(() => {
                    resolve('success');
                  }, 1000);
                }),
                {
                  loading: 'loading',
                  success: 'success',
                  error: 'error',
                },
              );
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.queryByTestId('description')).toHaveTextContent('loading');

      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.queryByTestId('description')).toHaveTextContent('success');
    });

    it('does not inherit a loading timeout when success does not specify one', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastManager.promise(
                new Promise((resolve) => {
                  setTimeout(() => {
                    resolve('success');
                  }, 1000);
                }),
                {
                  loading: {
                    description: 'loading',
                    timeout: 0,
                  },
                  success: {
                    description: 'success',
                  },
                  error: 'error',
                },
              );
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.queryByTestId('description')).toHaveTextContent('loading');

      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.queryByTestId('description')).toHaveTextContent('success');

      await vi.advanceTimersByTimeAsync(5000);
      await tick();

      expect(screen.queryByTestId('description')).toBe(null);
    });

    it('adds a toast with the loading state that is updated with the error state', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastManager
                .promise(
                  new Promise((_res, rej) => {
                    rej(new Error('error'));
                  }),
                  {
                    loading: 'loading',
                    success: 'success',
                    error: 'error',
                  },
                )
                .catch(() => {});
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await Promise.resolve();
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('error');
    });

    it('does not reopen a dismissed promise toast when it resolves', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let resolvePromise: (value: string) => void = () => {
        throw new Error('Promise resolver should be assigned before resolving.');
      };

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              const pendingPromise = new Promise<string>((resolve) => {
                resolvePromise = resolve;
              });

              toastManager.promise(pendingPromise, {
                loading: 'loading',
                success: 'success',
                error: 'error',
              });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('loading');

      await fireEvent.click(screen.getByLabelText('close-press'));
      await tick();
      resolvePromise('success');

      await Promise.resolve();
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });
  });

  describe('update', () => {
    it('updates a toast', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title' });
            },
          },
          {
            label: 'update method',
            onclick: () => {
              toastManager.update(toastId, { title: 'updated' });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.click(screen.getByRole('button', { name: 'update method' }));
      await tick();

      expect(screen.getByTestId('title')).toHaveTextContent('updated');
    });

    it('derives the update from the current toast when given a function', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager<{ count: number }>();
      let toastId = '';
      const updater = vi.fn((prevToast: ToastObject<{ count: number }>) => ({
        title: `${prevToast.title} updated`,
        data: { count: prevToast.data!.count + 1 },
      }));

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title', data: { count: 1 } });
            },
          },
          {
            label: 'update method',
            onclick: () => {
              toastManager.update(toastId, updater);
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.click(screen.getByRole('button', { name: 'update method' }));
      await tick();

      expect(updater).toHaveBeenCalledTimes(1);
      expect(updater.mock.calls[0][0].data).toEqual({ count: 1 });
      expect(screen.getByTestId('title')).toHaveTextContent('title updated');
    });

    it('resets the auto-dismiss timer when updating with the same timeout value', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title', timeout: 1000 });
            },
          },
          {
            label: 'reset timeout',
            onclick: () => {
              toastManager.update(toastId, { timeout: 1000 });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(900);
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'reset timeout' }));
      await tick();

      await vi.advanceTimersByTimeAsync(200);
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(800);
      await tick();
      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title', timeout: 0 });
            },
          },
          {
            label: 'set timeout',
            onclick: () => {
              toastManager.update(toastId, { timeout: 1000 });
            },
          },
          {
            label: 'reset timeout',
            onclick: () => {
              toastManager.update(toastId, { timeout: 1000 });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'set timeout' }));
      await tick();

      await vi.advanceTimersByTimeAsync(900);
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'reset timeout' }));
      await tick();

      await vi.advanceTimersByTimeAsync(200);
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await vi.advanceTimersByTimeAsync(800);
      await tick();
      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('auto-dismisses when updating timeout from 0 to a positive value', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title', timeout: 0 });
            },
          },
          {
            label: 'update method',
            onclick: () => {
              toastManager.update(toastId, { timeout: 1000 });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.queryByTestId('title')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'update method' }));
      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('schedules a timer when updating a loading toast to a non-loading type', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'loading', type: 'loading' });
            },
          },
          {
            label: 'update method',
            onclick: () => {
              toastManager.update(toastId, { title: 'success', type: 'success', timeout: 1000 });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('loading');

      await fireEvent.click(screen.getByRole('button', { name: 'update method' }));
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('success');

      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('does not clear the auto-dismiss timer when updated twice before a re-render', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'loading', type: 'loading' });
            },
          },
          {
            label: 'double update',
            onclick: () => {
              toastManager.update(toastId, { type: 'success', timeout: 1000 });
              toastManager.update(toastId, { title: 'new' });
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('loading');

      await fireEvent.click(screen.getByRole('button', { name: 'double update' }));
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('new');

      await vi.advanceTimersByTimeAsync(1000);
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });
  });

  describe('close', () => {
    it('closes a toast', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      let toastId = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId = toastManager.add({ title: 'title' });
            },
          },
          {
            label: 'close',
            onclick: () => {
              toastManager.close(toastId);
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('closes all toasts', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastManager.add({ title: 'title' });
            },
          },
          {
            label: 'close',
            onclick: () => {
              toastManager.close();
            },
          },
        ],
      });

      const button = screen.getByRole('button', { name: 'add' });
      for (let i = 0; i < 5; i += 1) {
        await fireEvent.click(button);
      }
      await tick();

      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await tick();

      expect(screen.queryByTestId('title')).toBe(null);
    });

    it('does not call onClose when closing toasts that are already ending', async () => {
      vi.useFakeTimers();
      const toastManager = Toast.createToastManager();
      const onCloseSpy1 = vi.fn(() => {
        toastManager.close();
      });
      const onCloseSpy2 = vi.fn();
      let toastId1 = '';

      render(ToastManagerHost, {
        toastManager,
        buttons: [
          {
            label: 'add',
            onclick: () => {
              toastId1 = toastManager.add({ title: 'toast 1', onClose: onCloseSpy1 });
              toastManager.add({ title: 'toast 2', onClose: onCloseSpy2 });
            },
          },
          {
            label: 'close',
            onclick: () => {
              toastManager.close(toastId1);
            },
          },
        ],
      });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await tick();

      expect(onCloseSpy1.mock.calls.length).toBe(1);
      expect(onCloseSpy2.mock.calls.length).toBe(1);
    });
  });
});
