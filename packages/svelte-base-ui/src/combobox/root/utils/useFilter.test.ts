import { expect, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import UseFilterHost from './__fixtures__/UseFilterHost.svelte';

describe('useComboboxFilter', () => {
  it('uses default options when called without arguments', () => {
    render(UseFilterHost, { mode: 'default' });
    expect(screen.getByText('true')).not.toBe(null);
  });

  it('matches the start and end of an item label', () => {
    render(UseFilterHost, { mode: 'start-end' });

    expect(screen.getByTestId('starts-match')).toHaveTextContent('true');
    expect(screen.getByTestId('starts-inner')).toHaveTextContent('false');
    expect(screen.getByTestId('starts-empty')).toHaveTextContent('true');
    expect(screen.getByTestId('starts-longer')).toHaveTextContent('false');
    expect(screen.getByTestId('ends-match')).toHaveTextContent('true');
    expect(screen.getByTestId('ends-inner')).toHaveTextContent('false');
    expect(screen.getByTestId('ends-empty')).toHaveTextContent('true');
    expect(screen.getByTestId('ends-longer')).toHaveTextContent('false');
    expect(screen.getByTestId('object-item')).toHaveTextContent('true');
  });

  it('filters selected and unselected items in single and multiple modes', async () => {
    const { rerender } = render(UseFilterHost, { mode: 'single-multiple', multiple: false });

    expect(screen.getByTestId('selected-match')).toHaveTextContent('true');
    expect(screen.getByTestId('item-match')).toHaveTextContent('true');

    await rerender({ mode: 'single-multiple', multiple: true });

    expect(screen.getByTestId('selected-match')).toHaveTextContent('false');
    expect(screen.getByTestId('item-match')).toHaveTextContent('true');
  });
});
