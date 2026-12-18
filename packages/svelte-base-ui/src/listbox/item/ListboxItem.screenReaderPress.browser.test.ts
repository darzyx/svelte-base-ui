import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { platform } from '../../utils/platform/index.js';
import ListboxBrowserHost from '../__fixtures__/ListboxBrowserHost.svelte';

vi.mock('../../utils/platform/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/platform/index.js')>();
  return { platform: { ...actual.platform, os: { ...actual.platform.os } } };
});

function pressWithScreenReader(element: Element) {
  const pointerInit: PointerEventInit = {
    pointerType: 'mouse',
    width: 1,
    height: 1,
    pressure: 0,
    bubbles: true,
    cancelable: true,
  };
  element.dispatchEvent(new PointerEvent('pointerdown', { ...pointerInit, detail: 0, buttons: 0 }));
  element.dispatchEvent(
    new MouseEvent('mousedown', { detail: 0, bubbles: true, cancelable: true }),
  );
  element.dispatchEvent(new PointerEvent('pointerup', pointerInit));
  element.dispatchEvent(new MouseEvent('mouseup', { detail: 0, bubbles: true, cancelable: true }));
  element.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true, cancelable: true }));
}

describe('<Listbox.Item /> screen reader presses', () => {
  it.each([{ os: 'Android' }, { os: 'iOS' }, { os: 'desktop' }])(
    'replaces the opt-in selection on a screen reader press on $os',
    async ({ os }) => {
      Object.assign(platform.os, { android: os === 'Android', ios: os === 'iOS' });
      const handleValueChange = vi.fn();
      const screen = await render(ListboxBrowserHost, {
        mode: 'screenReaderPress',
        onValueChange: handleValueChange,
      });

      const apple = screen.getByRole('option', { name: 'Apple' }).element() as HTMLElement;
      const banana = screen.getByRole('option', { name: 'Banana' }).element() as HTMLElement;
      const selected = () =>
        [apple, banana].filter((el) => el.getAttribute('aria-selected') === 'true');

      expect(selected()).toEqual([apple]);
      pressWithScreenReader(banana);
      flushSync();
      expect(selected()).toEqual([banana]);
      pressWithScreenReader(banana);
      flushSync();
      expect(selected()).toEqual([banana]);
      expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual([['b']]);
    },
  );
});
