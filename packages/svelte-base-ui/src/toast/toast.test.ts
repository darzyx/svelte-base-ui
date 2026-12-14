import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { createToastManager, Toast } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('<Toast />', () => {
  describeConformance(Toast.Viewport, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: Toast.Provider,
  }));

  it('supports toastManager.promise() transitioning from loading to success', async () => {
    const toastManager = createToastManager();
    const { getByText } = render(Tier3Host, { mode: 'toast', toastManager });

    let resolvePromise!: (val: string) => void;
    const p = new Promise<string>((r) => {
      resolvePromise = r;
    });

    const resultPromise = toastManager.promise(p, {
      loading: { title: 'Saving changes…' },
      success: (val) => ({ title: `Saved: ${val}` }),
      error: { title: 'Failed' },
    });

    await tick();
    expect(getByText('Saving changes…')).toBeInTheDocument();

    resolvePromise('OK');
    await resultPromise;
    await tick();
    expect(getByText('Saved: OK')).toBeInTheDocument();
  });
});
