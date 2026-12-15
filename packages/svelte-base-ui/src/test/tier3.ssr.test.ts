import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Tier3Host from '../tooltip/__fixtures__/Tier3Host.svelte';

describe('Tier 3 Overlays SSR', () => {
  it('renders Tooltip, PreviewCard, Dialog, AlertDialog, Drawer, and Toast cleanly on SSR without portals', () => {
    for (const mode of [
      'tooltip',
      'preview-card',
      'dialog',
      'alert-dialog',
      'drawer',
      'toast',
    ] as const) {
      const result = render(Tier3Host, { props: { mode, defaultOpen: true } });
      expect(result.body).not.toContain('data-base-ui-portal');
    }
  });
});
