import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AlertDialogRootUpstreamHost from './__fixtures__/AlertDialogRootUpstreamHost.svelte';

describe('<AlertDialog.Root /> (browser)', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('modality', () => {
    it('makes other interactive elements on the page inert when a modal dialog is open', async () => {
      await render(AlertDialogRootUpstreamHost, { scenario: 'modality' });

      expect(document.querySelector('[role="presentation"]')).not.toBe(null);
    });
  });
});
