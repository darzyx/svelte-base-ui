import { expect, vi, describe, it } from 'vitest';
import { clickHighlightedItem, getIndexAfterChipRemoval } from './parts.js';

describe('Combobox part utilities', () => {
  it('returns no index after removing the only chip', () => {
    expect(getIndexAfterChipRemoval(0, 1)).toBe(undefined);
  });

  it('does nothing when the highlighted item is not rendered', () => {
    const nativeEvent = new KeyboardEvent('keydown', { key: 'Enter' });
    const store = {
      getListElementAt: () => undefined,
      selectionEvent: null as Event | null,
    };

    clickHighlightedItem(store, 1, nativeEvent);

    expect(store.selectionEvent).toBe(null);
  });

  it('clicks the rendered highlighted item with the originating event', () => {
    const click = vi.fn();
    const nativeEvent = new KeyboardEvent('keydown', { key: 'Enter' });
    let selectionEventAtClick: Event | null = null;
    const list = [{ click } as unknown as HTMLElement];
    const store = {
      getListElementAt: (index: number) => list[index],
      selectionEvent: null as Event | null,
    };
    click.mockImplementation(() => {
      selectionEventAtClick = store.selectionEvent;
    });

    clickHighlightedItem(store, 0, nativeEvent);

    expect(click).toHaveBeenCalledOnce();
    expect(selectionEventAtClick).toBe(nativeEvent);
    expect(store.selectionEvent).toBe(null);
  });
});
