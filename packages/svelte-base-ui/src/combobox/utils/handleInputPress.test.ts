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

  it('ignores presses whose target is outside currentTarget (e.g. a nested portal)', () => {
    const focus = vi.fn();
    const preventDefault = vi.fn();
    const setOpen = vi.fn();
    const currentTarget = document.createElement('div');
    const portaledTarget = document.createElement('div');
    document.body.append(currentTarget, portaledTarget);
    try {
      const event = {
        currentTarget,
        target: portaledTarget,
        composedPath: () => [portaledTarget, document.body],
        preventDefault,
      } as unknown as Parameters<typeof handleInputPress>[0];
      const store = {
        openOnInputClick: true,
        inputElement: { focus } as unknown as HTMLInputElement,
        setOpen,
      };

      handleInputPress(event, store, false);

      expect(preventDefault).not.toHaveBeenCalled();
      expect(focus).not.toHaveBeenCalled();
      expect(setOpen).not.toHaveBeenCalled();
    } finally {
      currentTarget.remove();
      portaledTarget.remove();
    }
  });

  it('scopes interactive element checks to currentTarget so interactive ancestors do not block focus', () => {
    const focus = vi.fn();
    const preventDefault = vi.fn();
    const setOpen = vi.fn();
    const ancestorButton = document.createElement('div');
    ancestorButton.setAttribute('role', 'button');
    const currentTarget = document.createElement('div');
    const nonInteractiveChild = document.createElement('span');
    currentTarget.appendChild(nonInteractiveChild);
    ancestorButton.appendChild(currentTarget);
    document.body.appendChild(ancestorButton);
    try {
      const event = {
        currentTarget,
        target: nonInteractiveChild,
        composedPath: () => [nonInteractiveChild, currentTarget, ancestorButton, document.body],
        preventDefault,
      } as unknown as Parameters<typeof handleInputPress>[0];
      const store = {
        openOnInputClick: true,
        inputElement: { focus } as unknown as HTMLInputElement,
        setOpen,
      };

      handleInputPress(event, store, false);

      expect(preventDefault).toHaveBeenCalledOnce();
      expect(focus).toHaveBeenCalledOnce();
      expect(setOpen).toHaveBeenCalledOnce();
    } finally {
      ancestorButton.remove();
    }
  });
});
