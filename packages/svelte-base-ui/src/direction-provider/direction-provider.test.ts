import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import DirectionProviderHost from './__fixtures__/DirectionProviderHost.svelte';

describe('<DirectionProvider />', () => {
  it('defaults useDirection to ltr outside a provider', () => {
    render(DirectionProviderHost, { wrapped: false });
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
  });

  it('provides the configured direction to descendants', async () => {
    const { rerender } = render(DirectionProviderHost, { direction: 'rtl' });
    expect(screen.getByTestId('direction')).toHaveTextContent('rtl');

    await rerender({ direction: 'ltr' });
    expect(screen.getByTestId('direction')).toHaveTextContent('ltr');
  });
});
