import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import CSPProvider from './CSPProvider.svelte';

describe('<CSPProvider />', () => {
  it('mounts cleanly with nonce and disableStyleElements', () => {
    const { unmount } = render(CSPProvider, {
      nonce: 'abc123',
      disableStyleElements: true,
    });
    expect(() => unmount()).not.toThrow();
  });
});
