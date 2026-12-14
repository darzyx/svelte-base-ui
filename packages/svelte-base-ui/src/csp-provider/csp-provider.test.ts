import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CSPProviderHost from './__fixtures__/CSPProviderHost.svelte';

function queryDisableScrollbarStyle() {
  const styles = Array.from(document.querySelectorAll('style'));
  return (
    styles.find((element) => element.textContent?.includes('base-ui-disable-scrollbar')) ?? null
  );
}

describe('<CSPProvider />', () => {
  it('does not render inline style tags when disableStyleElements is true', () => {
    render(CSPProviderHost, { scenario: 'scroll-area', disableStyleElements: true });
    expect(queryDisableScrollbarStyle()).toBeNull();
  });

  it('does not render Select inline style tags when disableStyleElements is true', () => {
    render(CSPProviderHost, { scenario: 'select', disableStyleElements: true });
    expect(queryDisableScrollbarStyle()).toBeNull();
  });

  it('applies nonce to inline style tags', () => {
    render(CSPProviderHost, { scenario: 'scroll-area', nonce: 'test-nonce' });
    const style = queryDisableScrollbarStyle();
    expect(style).not.toBeNull();
    expect(style).toHaveAttribute('nonce', 'test-nonce');
  });

  it('renders inline style tags by default', () => {
    render(CSPProviderHost, { scenario: 'scroll-area-default' });
    const style = queryDisableScrollbarStyle();
    expect(style).not.toBeNull();
  });
});
