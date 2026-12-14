import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import DrawerIndentBackgroundHost from './__fixtures__/DrawerIndentBackgroundHost.svelte';

describe('<Drawer.IndentBackground />', () => {
  it('sets data-active when any drawer is open', async () => {
    const { rerender } = render(DrawerIndentBackgroundHost, { open: false });

    const background = screen.getByTestId('bg');

    expect(background.getAttribute('data-inactive')).toBe('');
    expect(background.getAttribute('data-active')).toBeNull();

    await rerender({ open: true });
    await tick();

    expect(background.getAttribute('data-active')).toBe('');
    expect(background.getAttribute('data-inactive')).toBeNull();
  });
});
