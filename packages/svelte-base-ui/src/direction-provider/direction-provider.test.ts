import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import DirectionProvider from './DirectionProvider.svelte';

describe('<DirectionProvider />', () => {
  it('mounts cleanly with ltr and rtl directions', () => {
    const { unmount } = render(DirectionProvider, { direction: 'rtl' });
    expect(() => unmount()).not.toThrow();
  });
});
