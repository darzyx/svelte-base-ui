import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { PopupTriggerMap } from '../utils/popups/popupTriggerMap.js';
import { FloatingRootStore } from './FloatingRootStore.svelte.js';
import type { CreateFloatingReturn, VirtualElement } from './index.js';
import CreateFloatingHost from './__fixtures__/CreateFloatingHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('createFloating', () => {
  afterEach(() => {
    cleanup();
  });

  test('uses the supplied root store while preserving DOM and position references', async () => {
    const referenceElement = document.createElement('button');
    const floatingElement = document.createElement('div');
    document.body.append(referenceElement, floatingElement);

    try {
      const store = new FloatingRootStore({
        open: () => true,
        triggerElements: new PopupTriggerMap(),
        onOpenChange: vi.fn(),
      });
      store.setReferenceElement(referenceElement);
      store.setFloatingElement(floatingElement);

      let floating: CreateFloatingReturn | undefined;

      render(CreateFloatingHost, {
        props: {
          rootContext: store,
          onReady: (value: CreateFloatingReturn) => {
            floating = value;
          },
        },
      });
      await flushMicrotasks();

      expect(floating?.context.rootStore).toBe(store);
      expect(floating?.context.dataRef).toBe(store.context.dataRef);
      expect(floating?.context.events).toBe(store.context.events);
      expect(floating?.context.elements.floating).toBe(floatingElement);
      expect(floating?.context.elements.domReference).toBe(referenceElement);

      const positionReference: VirtualElement = {
        getBoundingClientRect: () => new DOMRect(1, 2, 3, 4),
      };

      store.setPositionReference(positionReference);
      await flushMicrotasks();

      expect(floating?.context.elements.reference).toBe(positionReference);
      expect(store.domReferenceElement).toBe(referenceElement);
      expect(floating?.context.elements.domReference).toBe(referenceElement);
    } finally {
      referenceElement.remove();
      floatingElement.remove();
    }
  });
});
