import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import AttachmentStability from './__fixtures__/AttachmentStability.svelte';

describe('<Render />', () => {
  it.each([false, true])(
    'never tears down stable attachments when reactive state changes (useSnippet=%s)',
    async (useSnippet) => {
      const onMount = vi.fn();
      const onCleanup = vi.fn();

      const { getByTestId, rerender, unmount } = render(AttachmentStability, {
        active: false,
        onMount,
        onCleanup,
        useSnippet,
      });

      const el = getByTestId('target');
      expect(el).toHaveClass('is-idle');
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      await rerender({ active: true, onMount, onCleanup, useSnippet });
      expect(el).toHaveClass('is-active');
      expect(el).toHaveAttribute('data-active', '');
      // Critical ADR 003 invariant: attachment did NOT tear down or re-mount!
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      await rerender({ active: false, onMount, onCleanup, useSnippet });
      expect(el).toHaveClass('is-idle');
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      unmount();
      expect(onCleanup).toHaveBeenCalledTimes(1);
    },
  );

  it('honors event.preventBaseUIHandler() on merged DOM handlers', () => {
    const onInternalClick = vi.fn();
    const { getByTestId } = render(AttachmentStability, {
      onInternalClick,
      preventInternal: true,
    });

    fireEvent.click(getByTestId('target'));
    expect(onInternalClick).not.toHaveBeenCalled();
  });
});
