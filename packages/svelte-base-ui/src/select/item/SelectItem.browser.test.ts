import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import SelectItemHost from '../__fixtures__/SelectItemHost.svelte';

describe('<Select.Item /> browser', () => {
  it('should allow pointer click after a typeahead sequence that ends with Space', async () => {
    const screen = await render(SelectItemHost, { mode: 'typeahead-space-click' });

    const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
    const [firstItem, secondItem] = options;
    expect(firstItem).toBeDefined();
    expect(secondItem).toBeDefined();

    firstItem!.focus();

    await userEvent.keyboard('item t ');

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(secondItem);
    });

    await userEvent.click(secondItem!);

    await vi.waitFor(() => {
      expect(screen.getByTestId('value').element().textContent).toBe('two');
    });
  });
});
