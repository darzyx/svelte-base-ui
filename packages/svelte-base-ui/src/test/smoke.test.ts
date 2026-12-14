import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import Smoke from './__fixtures__/Smoke.svelte';

describe('harness (unit)', () => {
  it('mounts a Svelte 5 component with $props.id() in jsdom', () => {
    const { getByTestId } = render(Smoke, { label: 'hello' });
    const el = getByTestId('smoke');
    expect(el).toHaveTextContent('hello');
    expect(el.id).toBeTruthy();
  });
});
