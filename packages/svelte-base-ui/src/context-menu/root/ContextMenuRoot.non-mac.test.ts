import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import ContextMenuRootHost from '../__fixtures__/ContextMenuRootHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: { ...actual.platform.os, mac: false, apple: false },
    },
  };
});

describe('<ContextMenu.Root /> (non-Mac)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describe('interactions', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    it('ignores context menu mouseup on non-Mac platforms', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'basic',
          alignOffset: 0,
          onOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 12, clientY: 12, button: 2 });

      await screen.findByTestId('context-popup');
      const item = screen.getByTestId('context-item');

      await fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
      await fireEvent.mouseUp(item, { button: 2, clientX: 24, clientY: 24 });

      await waitFor(() => {
        expect(screen.queryByTestId('context-popup')).not.toBe(null);
      });

      expect(onOpenChange.mock.calls.length).toBe(1);
    });
  });
});
