import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Tabs } from '../index.js';
import type { TabsIndicatorState } from '../types.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import TabsIndicatorConformanceWrapper from './__fixtures__/TabsIndicatorConformanceWrapper.svelte';
import TabsIndicatorUpstreamHost from './__fixtures__/TabsIndicatorUpstreamHost.svelte';

describe('<Tabs.Indicator />', () => {
  describeConformance(Tabs.Indicator, () => ({
    wrapper: TabsIndicatorConformanceWrapper,
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
  }));

  it('exposes null active tab state when the selected value has no matching tab', async () => {
    const indicatorStates: TabsIndicatorState[] = [];

    render(TabsIndicatorUpstreamHost, {
      mode: 'missing',
      onIndicatorState: (state: TabsIndicatorState) => {
        indicatorStates.push(state);
      },
    });

    await Promise.resolve();
    await tick();

    expect(indicatorStates.length).toBeGreaterThanOrEqual(1);
    const state = indicatorStates.at(-1)!;
    expect(state.activeTabPosition).toBe(null);
    expect(state.activeTabSize).toBe(null);
    expect(screen.getByTestId('bubble')).toHaveAttribute('hidden');
  });

  describe('pre-hydration rendering', () => {
    it('renders the inline pre-hydration script during server-side rendering', async () => {
      const result = await renderAndHydrate({
        component: TabsIndicatorUpstreamHost,
        props: { mode: 'prehydration' },
      });

      try {
        const ssrContainer = document.createElement('div');
        ssrContainer.innerHTML = result.ssrHtml;
        expect(ssrContainer.querySelector('script')).not.toBe(null);
      } finally {
        result.cleanup();
      }
    });

    it('inlines the script contents during server-side rendering', async () => {
      const result = await renderAndHydrate({
        component: TabsIndicatorUpstreamHost,
        props: { mode: 'prehydration' },
      });

      try {
        const ssrContainer = document.createElement('div');
        ssrContainer.innerHTML = result.ssrHtml;
        const script = ssrContainer.querySelector('script');
        expect(script).not.toBe(null);
        expect(script?.innerHTML).not.toBe('');
      } finally {
        result.cleanup();
      }
    });

    it('applies the CSP nonce to the pre-hydration script', async () => {
      const result = await renderAndHydrate({
        component: TabsIndicatorUpstreamHost,
        props: { mode: 'prehydration', nonce: 'test-nonce' },
      });

      try {
        const ssrContainer = document.createElement('div');
        ssrContainer.innerHTML = result.ssrHtml;
        expect(ssrContainer.querySelector('script')).toHaveAttribute('nonce', 'test-nonce');
      } finally {
        result.cleanup();
      }
    });

    it('keeps the script during hydration and removes it afterwards', async () => {
      const result = await renderAndHydrate({
        component: TabsIndicatorUpstreamHost,
        props: { mode: 'prehydration' },
      });

      try {
        const ssrContainer = document.createElement('div');
        ssrContainer.innerHTML = result.ssrHtml;
        expect(ssrContainer.querySelector('script')).not.toBe(null);

        await tick();
        expect(result.container.querySelector('script')).toBe(null);
      } finally {
        result.cleanup();
      }
    });
  });
});
