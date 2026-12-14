import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import CollectionHost from './__fixtures__/CollectionHost.svelte';

describe('<Combobox.Collection />', () => {
  it('renders filtered items', () => {
    render(CollectionHost, { mode: 'filtered' });

    expect(screen.getByTestId('item-alpha')).not.toBe(null);
    expect(screen.getByTestId('item-beta')).not.toBe(null);
    expect(screen.getByTestId('item-alpine')).not.toBe(null);
  });

  it('renders nothing when a nested group does not provide items', () => {
    render(CollectionHost, { mode: 'empty-group' });

    const group = screen.getByTestId('group');
    expect(group.textContent).toBe('');
    expect(group.children).toHaveLength(0);
  });
});
