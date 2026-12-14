import { describe, expect, it } from 'vitest';
import { render as ssrRender } from 'svelte/server';
import UseButtonHost from '../__fixtures__/UseButtonHost.svelte';

describe('useButton (SSR)', () => {
  it('should server-side render', () => {
    const { body } = ssrRender(UseButtonHost, {
      props: { tag: 'span', native: false, disabled: true },
    });
    expect(body).toContain('role="button"');
  });

  it('adds disabled attribute', () => {
    const { body } = ssrRender(UseButtonHost, {
      props: { tag: 'button', disabled: true, label: 'Submit' },
    });
    expect(body).toContain('disabled');
    expect(body).toContain('Submit');
  });
});
