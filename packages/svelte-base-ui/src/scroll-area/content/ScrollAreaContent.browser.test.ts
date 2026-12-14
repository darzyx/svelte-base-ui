import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ScrollAreaContentHost from './__fixtures__/ScrollAreaContentHost.svelte';

describe('<ScrollArea.Content /> (browser)', () => {
  it('recomputes overflow when observed content resizes', async () => {
    const { getByTestId, rerender } = await render(ScrollAreaContentHost, {
      mode: 'resize',
      contentHeight: 50,
    });
    const root = getByTestId('root');

    await expect.element(root).not.toHaveAttribute('data-has-overflow-y');

    await rerender({ mode: 'resize', contentHeight: 1000 });

    await expect.element(root).toHaveAttribute('data-has-overflow-y');
  });
});
