import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import DrawerIndentHost from './__fixtures__/DrawerIndentHost.svelte';

describe('<Drawer.Indent />', () => {
  it('sets data-active when any drawer is open', async () => {
    const { rerender } = render(DrawerIndentHost, { open: false });

    expect(screen.getByTestId('indent')).toHaveAttribute('data-inactive', '');
    expect(screen.getByTestId('indent')).not.toHaveAttribute('data-active');

    await rerender({ open: true });
    await tick();

    expect(screen.getByTestId('indent')).toHaveAttribute('data-active', '');
    expect(screen.getByTestId('indent')).not.toHaveAttribute('data-inactive');
    expect(screen.getByTestId('bg')).toHaveAttribute('data-active', '');
  });
});
