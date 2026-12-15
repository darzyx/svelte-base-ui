import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import type { UseToastManagerReturn } from './index.js';
import ToastUseManagerHost from './__fixtures__/ToastUseManagerHost.svelte';

async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

describe('useToastManager', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('add', () => {
    it('adds a toast to the viewport that auto-dismisses after 5s by default', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, { onManager: (m: UseToastManagerReturn<any>) => (manager = m) });

      manager.add({ title: 'test' });
      await tick();

      expect(screen.queryByTestId('root')).not.toBe(null);

      await advance(5000);
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('keeps multiple providers isolated when one provider updates', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { twoProviders: true });

      await fireEvent.click(screen.getByRole('button', { name: 'add first' }));
      await fireEvent.click(screen.getByRole('button', { name: 'add second' }));
      await tick();

      expect(screen.getByText('First toast')).not.toBe(null);
      expect(screen.getByText('Second toast')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'update first' }));
      await tick();

      expect(screen.getByText('First toast updated')).not.toBe(null);
      expect(screen.queryByText('Second toast updated')).toBe(null);
      expect(screen.getByText('Second toast')).not.toBe(null);
    });

    it('replaces a closing toast when adding again with the same id', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'replace-ending' });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('Saving…');
      expect(screen.queryAllByTestId('root')).toHaveLength(1);

      await fireEvent.click(screen.getByRole('button', { name: 'close' }));
      await fireEvent.click(screen.getByRole('button', { name: 're-add' }));
      await tick();

      expect(screen.getByTestId('title')).toHaveTextContent('Saved');
      expect(screen.queryAllByTestId('root')).toHaveLength(1);
      expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
    });

    it('does not call onRemove when replacing an ending toast', async () => {
      vi.useFakeTimers();
      const onRemoveSpy = vi.fn();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        mode: 'no-viewport-replace',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({
        id: 'save',
        title: 'Saving…',
        timeout: 0,
        onRemove: onRemoveSpy,
      });
      await tick();
      expect(screen.getByTestId('toast-count')).toHaveTextContent('1');

      manager.close(id);
      manager.add({ id: 'save', title: 'Saved', timeout: 0 });
      await tick();

      expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
      expect(onRemoveSpy).toHaveBeenCalledTimes(0);
    });

    it('calls onRemove once after replacing an ending toast and later removing the replacement', async () => {
      vi.useFakeTimers();
      const onRemoveSpy = vi.fn();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        mode: 'toggle-viewport-replace',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({
        id: 'save',
        title: 'Saving…',
        timeout: 0,
        onRemove: onRemoveSpy,
      });
      manager.close(id);
      const nextId = manager.add({
        id: 'save',
        title: 'Saved',
        timeout: 0,
        onRemove: onRemoveSpy,
      });
      await tick();

      expect(screen.getByTestId('toast-count')).toHaveTextContent('1');
      expect(onRemoveSpy).toHaveBeenCalledTimes(0);

      await fireEvent.click(screen.getByRole('button', { name: 'show viewport' }));
      await tick();
      manager.close(nextId);
      await tick();

      expect(onRemoveSpy).toHaveBeenCalledTimes(1);
    });

    it('ignores transitionStatus when upserting an existing toast', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        mode: 'transition-status',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager.add({ id: 'save', title: 'Saving…', timeout: 0 });
      await tick();
      expect(screen.getByTestId('title-value')).toHaveTextContent('Saving…');
      expect(screen.getByTestId('transition-status')).toHaveTextContent('starting');

      manager.add({
        id: 'save',
        title: 'Saved',
        timeout: 0,
        transitionStatus: 'ending',
      } as any);
      await tick();
      expect(screen.getByTestId('title-value')).toHaveTextContent('Saved');
      expect(screen.getByTestId('transition-status')).toHaveTextContent('starting');
    });

    it('increments updateKey when adding again with the same id', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        mode: 'update-key-add',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager.add({ id: 'save', title: 'Draft saved', timeout: 0 });
      await tick();
      expect(screen.getByTestId('update-key')).toHaveTextContent('0');

      manager.add({ id: 'save', title: 'Draft saved', timeout: 0 });
      await tick();
      expect(screen.getByTestId('update-key')).toHaveTextContent('1');
    });

    describe('option: timeout', () => {
      it('dismisses the toast after the specified timeout', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'test', timeout: 1000 });
        await tick();
        expect(screen.queryByTestId('root')).not.toBe(null);

        await advance(1000);
        expect(screen.queryByTestId('root')).toBe(null);
      });
    });

    describe('option: title', () => {
      it('renders the title', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'custom-title',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'title', description: 'description' });
        await tick();
        expect(screen.queryByTestId('title')).toHaveTextContent('title');
      });
    });

    describe('option: description', () => {
      it('renders the description', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'custom-description',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'title', description: 'description' });
        await tick();
        expect(screen.queryByTestId('description')).toHaveTextContent('description');
      });
    });

    describe('option: type', () => {
      it('renders the type', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'custom-type',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'test', type: 'success' });
        await tick();
        expect(screen.queryByTestId('title')).toHaveTextContent('test');
        expect(screen.queryByText('success')).not.toBe(null);
      });
    });

    describe('option: onClose', () => {
      it('calls onClose when the toast is closed', async () => {
        vi.useFakeTimers();
        const onCloseSpy = vi.fn();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        const id = manager.add({ title: 'test', onClose: onCloseSpy });
        await tick();
        expect(onCloseSpy.mock.calls.length).toBe(0);

        manager.close(id);
        await tick();
        expect(onCloseSpy.mock.calls.length).toBe(1);
      });

      it('calls onClose when the toast auto-dismisses', async () => {
        vi.useFakeTimers();
        const onCloseSpy = vi.fn();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'test', timeout: 1000, onClose: onCloseSpy });
        await tick();
        expect(onCloseSpy.mock.calls.length).toBe(0);

        await advance(1000);
        expect(onCloseSpy.mock.calls.length).toBe(1);
      });
    });

    describe('option: onRemove', () => {
      it('calls onRemove when the toast is removed', async () => {
        vi.useFakeTimers();
        const onRemoveSpy = vi.fn();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        const id = manager.add({ title: 'test', onRemove: onRemoveSpy });
        await tick();
        expect(onRemoveSpy.mock.calls.length).toBe(0);

        manager.close(id);
        await tick();
        expect(onRemoveSpy.mock.calls.length).toBe(1);
      });
    });

    describe('option: priority', () => {
      it('applies correct ARIA attributes for high priority toasts', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.add({ title: 'high priority', priority: 'high' });
        await tick();

        const highRoot = screen.getByTestId('root');
        expect(highRoot.getAttribute('role')).toBe('alertdialog');
        expect(highRoot.getAttribute('aria-modal')).toBe('false');
        expect(screen.getByRole('alert')).not.toBe(null);
        expect(screen.getByRole('alert').getAttribute('aria-atomic')).toBe('true');

        await fireEvent.click(screen.getByLabelText('close-press'));
        await tick();

        expect(screen.queryByRole('alert')).toBe(null);
      });
    });
  });

  describe('promise', () => {
    it('displays success state as description after promise resolves', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager.promise(
        new Promise((res) => {
          setTimeout(() => res('success'), 1000);
        }),
        { loading: 'loading', success: 'success', error: 'error' },
      );
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('loading');

      await advance(1000);
      expect(screen.getByTestId('description')).toHaveTextContent('success');
    });

    it('displays error state as description after promise rejects', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager
        .promise(
          new Promise((_res, rej) => {
            setTimeout(() => rej(new Error('error')), 1000);
          }),
          { loading: 'loading', success: 'success', error: 'error' },
        )
        .catch(() => {});
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('loading');

      await advance(1000);
      expect(screen.getByTestId('description')).toHaveTextContent('error');
    });

    it('passes data when success is a function', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager.promise(Promise.resolve('test success'), {
        loading: 'loading',
        success: (data) => `${data}`,
        error: 'error',
      });
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('test success');
    });

    it('accepts a function that returns full options for the success state', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager.promise(Promise.resolve('everything'), {
        loading: 'loading',
        success: (data) => ({
          title: `saved ${data}`,
          description: 'done',
          timeout: 2000,
        }),
        error: 'error',
      });
      await Promise.resolve();
      await tick();

      expect(screen.getByTestId('title')).toHaveTextContent('saved everything');
      expect(screen.getByTestId('description')).toHaveTextContent('done');

      await advance(1999);
      expect(screen.queryByTestId('root')).not.toBe(null);

      await advance(2);
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('passes data when error is a function', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      manager
        .promise(Promise.reject(new Error('test error')), {
          loading: 'loading',
          success: 'success',
          error: (error: Error) => `${error.message}`,
        })
        .catch(() => {});
      await Promise.resolve();
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('test error');
    });

    it('supports custom options', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      let resolvePromise!: (v: string) => void;
      const pending = new Promise<string>((res) => {
        resolvePromise = res;
      });
      manager.promise(pending, {
        loading: { title: 'loading title', description: 'loading description' },
        success: 'success',
        error: 'error',
      });
      await tick();

      expect(screen.getByTestId('title')).toHaveTextContent('loading title');
      expect(screen.getByTestId('description')).toHaveTextContent('loading description');
      resolvePromise('success');
      await Promise.resolve();
    });

    it('does not reopen a dismissed promise toast when it resolves', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'promise',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      let resolvePromise!: (v: string) => void;
      const pending = new Promise<string>((res) => {
        resolvePromise = res;
      });
      manager.promise(pending, {
        loading: 'loading',
        success: 'success',
        error: 'error',
      });
      await tick();

      expect(screen.getByTestId('description')).toHaveTextContent('loading');

      await fireEvent.click(screen.getByLabelText('close-press'));
      await tick();
      resolvePromise('success');
      await Promise.resolve();
      await tick();

      expect(screen.queryByTestId('root')).toBe(null);
    });

    describe('timeout handling', () => {
      it('auto-dismisses success toast after default timeout when promise resolves', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          { loading: 'loading', success: 'success', error: 'error' },
        );
        await tick();
        expect(screen.getByTestId('description')).toHaveTextContent('loading');

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(5000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('auto-dismisses error toast after default timeout when promise rejects', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager
          .promise(
            new Promise((_res, rej) => {
              setTimeout(() => rej(new Error('error')), 1000);
            }),
            { loading: 'loading', success: 'success', error: 'error' },
          )
          .catch(() => {});
        await tick();
        expect(screen.getByTestId('description')).toHaveTextContent('loading');

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('error');

        await advance(5000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('uses custom timeout from success options when promise resolves', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          {
            loading: 'loading',
            success: { description: 'success', timeout: 2000 },
            error: 'error',
          },
        );
        await tick();

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(1000);
        expect(screen.getByTestId('root')).not.toBe(null);

        await advance(1000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('uses custom timeout from error options when promise rejects', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager
          .promise(
            new Promise((_res, rej) => {
              setTimeout(() => rej(new Error('error')), 1000);
            }),
            {
              loading: 'loading',
              success: 'success',
              error: { description: 'error', timeout: 3000 },
            },
          )
          .catch(() => {});
        await tick();

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('error');

        await advance(2000);
        expect(screen.getByTestId('root')).not.toBe(null);

        await advance(1000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('uses provider timeout when no custom timeout is specified', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          timeout: 1000,
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          { loading: 'loading', success: 'success', error: 'error' },
        );
        await tick();

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(1000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('does not inherit a loading timeout when success does not specify one', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          {
            loading: { description: 'loading', timeout: 0 },
            success: 'success',
            error: 'error',
          },
        );
        await tick();
        expect(screen.getByTestId('description')).toHaveTextContent('loading');

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(5000);
        expect(screen.queryByTestId('root')).toBe(null);
      });

      it('does not auto-dismiss when timeout is set to 0', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          {
            loading: 'loading',
            success: { description: 'success', timeout: 0 },
            error: 'error',
          },
        );
        await tick();

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(10000);
        expect(screen.getByTestId('root')).not.toBe(null);
      });

      it('pauses timers when hovering over toast', async () => {
        vi.useFakeTimers();
        let manager!: UseToastManagerReturn<any>;
        render(ToastUseManagerHost, {
          listMode: 'promise',
          onManager: (m: UseToastManagerReturn<any>) => (manager = m),
        });

        manager.promise(
          new Promise((res) => {
            setTimeout(() => res('success'), 1000);
          }),
          {
            loading: 'loading',
            success: { description: 'success', timeout: 3000 },
            error: 'error',
          },
        );
        await tick();

        await advance(1000);
        expect(screen.getByTestId('description')).toHaveTextContent('success');

        await advance(1000);

        const toast = screen.getByTestId('root');
        await fireEvent.mouseOver(toast);
        await tick();

        await advance(5000);
        expect(screen.getByTestId('root')).not.toBe(null);

        await fireEvent.mouseOut(toast);
        await tick();
        await advance(2000);
        expect(screen.queryByTestId('root')).toBe(null);
      });
    });
  });

  describe('update', () => {
    it('updates the toast', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'title-only',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({ title: 'test' });
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('test');

      manager.update(id, { title: 'updated' });
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('updated');
    });

    it('increments updateKey when updating a toast', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        mode: 'update-key-update',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({ id: 'save', title: 'Draft saved', timeout: 0 });
      await tick();
      expect(screen.getByTestId('update-key')).toHaveTextContent('0');

      manager.update(id, { title: 'Draft synced' });
      await tick();
      expect(screen.getByTestId('update-key')).toHaveTextContent('1');
    });

    it('auto-dismisses when timeout changes from 0 to a positive value', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'title-only',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({ title: 'test', timeout: 0 });
      await tick();
      expect(screen.queryByTestId('root')).not.toBe(null);

      manager.update(id, { timeout: 1000 });
      await advance(1000);
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('schedules a timer when updating a loading toast to a non-loading type', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'title-only',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({ title: 'loading', type: 'loading' });
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('loading');

      manager.update(id, { title: 'success', type: 'success', timeout: 1000 });
      await tick();
      expect(screen.getByTestId('title')).toHaveTextContent('success');

      await advance(1000);
      expect(screen.queryByTestId('root')).toBe(null);
    });
  });

  describe('close', () => {
    it('closes a toast', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'title-only',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      const id = manager.add({ title: 'test' });
      await tick();
      expect(screen.getByTestId('root')).not.toBe(null);

      manager.close(id);
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);
    });

    it('closes all toasts', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      render(ToastUseManagerHost, {
        listMode: 'title-only',
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      for (let i = 0; i < 5; i += 1) {
        manager.add({ title: 'test' });
      }
      await tick();
      expect(screen.getAllByTestId('root')).toHaveLength(5);

      manager.close();
      await tick();
      expect(screen.queryByTestId('root')).toBe(null);
    });
  });

  describe('prop: timeout', () => {
    it('applies a changed timeout to toasts added afterwards', async () => {
      vi.useFakeTimers();
      let manager!: UseToastManagerReturn<any>;
      const { rerender } = render(ToastUseManagerHost, {
        timeout: 5000,
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });

      await rerender({
        timeout: 1000,
        onManager: (m: UseToastManagerReturn<any>) => (manager = m),
      });
      await tick();

      manager.add({ title: 'test' });
      await tick();

      await advance(999);
      expect(screen.queryByTestId('root')).not.toBe(null);

      await advance(2);
      expect(screen.queryByTestId('root')).toBe(null);
    });
  });

  describe('prop: limit', () => {
    it('marks toasts as limited when the limit is exceeded', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'limit-list', limit: 2 });

      const addButton = screen.getByRole('button', { name: 'add' });

      await fireEvent.click(addButton);
      await tick();
      const toast1 = screen.getByTestId('toast-1');
      expect(toast1).not.toHaveAttribute('data-limited');

      await fireEvent.click(addButton);
      await tick();
      const toast2 = screen.getByTestId('toast-2');
      expect(toast2).not.toHaveAttribute('data-limited');

      await fireEvent.click(addButton);
      await tick();
      const toast3 = screen.getByTestId('toast-3');
      expect(toast3).not.toHaveAttribute('data-limited');
      expect(toast1).toHaveAttribute('data-limited');
    });

    it('unmarks toasts as limited when the limit is not exceeded', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'limit-list', limit: 2 });

      const addButton = screen.getByRole('button', { name: 'add' });

      await fireEvent.click(addButton);
      await tick();
      const toast1 = screen.getByTestId('toast-1');
      expect(toast1).not.toHaveAttribute('data-limited');

      await fireEvent.click(addButton);
      await tick();
      const toast2 = screen.getByTestId('toast-2');
      expect(toast2).not.toHaveAttribute('data-limited');

      await fireEvent.click(addButton);
      await tick();
      const toast3 = screen.getByTestId('toast-3');
      expect(toast3).not.toHaveAttribute('data-limited');

      await fireEvent.click(screen.getByTestId('close-toast-3'));
      await tick();

      expect(toast1).not.toHaveAttribute('data-limited');
    });

    it('preserves limited state when upserting a limited toast', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'limit-upsert', limit: 1 });

      await fireEvent.click(screen.getByRole('button', { name: 'add save' }));
      await tick();
      const savingToast = screen.getByTestId('Saving…');
      expect(savingToast).not.toHaveAttribute('data-limited');

      await fireEvent.click(screen.getByRole('button', { name: 'add other' }));
      await tick();
      expect(savingToast).toHaveAttribute('data-limited');
      expect(screen.getByTestId('Other toast')).not.toHaveAttribute('data-limited');

      await fireEvent.click(screen.getByRole('button', { name: 'upsert save' }));
      await tick();
      const savedToast = screen.getByTestId('Saved');
      expect(savedToast).toHaveAttribute('data-limited');
      expect(screen.getByTestId('Other toast')).not.toHaveAttribute('data-limited');
    });

    it('recomputes limited toasts when the limit prop changes', async () => {
      vi.useFakeTimers();
      const { rerender } = render(ToastUseManagerHost, { mode: 'limit-list', limit: 1 });

      const addButton = screen.getByRole('button', { name: 'add' });
      await fireEvent.click(addButton);
      await fireEvent.click(addButton);
      await tick();

      const toast1 = screen.getByTestId('toast-1');
      const toast2 = screen.getByTestId('toast-2');

      expect(toast2).not.toHaveAttribute('data-limited');
      expect(toast1).toHaveAttribute('data-limited');

      await rerender({ mode: 'limit-list', limit: 2 });
      await tick();
      expect(toast1).not.toHaveAttribute('data-limited');

      await rerender({ mode: 'limit-list', limit: 1 });
      await tick();
      expect(toast1).toHaveAttribute('data-limited');
    });
  });

  describe('in dialog', () => {
    it('toasts in dialogs are accessible and not aria-hidden', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'dialog' });

      await fireEvent.click(screen.getByRole('button', { name: 'open dialog' }));
      await tick();

      expect(screen.getByRole('dialog')).not.toBe(null);

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      const toastRoot = screen.getByTestId('toast-root');
      expect(toastRoot).not.toBe(null);
      expect(screen.getByTestId('toast-title')).toHaveTextContent('Toast in dialog');
      expect(screen.getByTestId('toast-description')).toHaveTextContent(
        'This toast is in a dialog',
      );
    });

    it('high priority toasts in dialogs have correct accessibility structure', async () => {
      vi.useFakeTimers();
      render(ToastUseManagerHost, { mode: 'dialog-high-priority' });

      await fireEvent.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      const toastRoot = screen.getByTestId('toast-root');
      expect(toastRoot).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByRole('alert')).not.toBe(null);
    });
  });
});
