import { expect, vi, describe, it } from 'vitest';
import { handleInputPress } from './handleInputPress.js';

describe('handleInputPress', () => {
  it('handles an event whose target is not an Element', () => {
    const focus = vi.fn();
    const preventDefault = vi.fn();
    const currentTarget = document.createElement('div');
    const textNode = document.createTextNode('padding');
    const event = {
      currentTarget,
      target: textNode,
      composedPath: () => [textNode, currentTarget],
      preventDefault,
    } as unknown as Parameters<typeof handleInputPress>[0];
    const store = {
      openOnInputClick: false,
      inputElement: { focus } as unknown as HTMLInputElement,
      setOpen: vi.fn(),
    };

    handleInputPress(event, store, false);

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledOnce();
  });
});
