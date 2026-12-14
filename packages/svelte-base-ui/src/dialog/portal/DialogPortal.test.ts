import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPortalHost from './__fixtures__/DialogPortalHost.svelte';

describe('<Dialog.Portal />', () => {
  describeConformance(Dialog.Portal, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: Dialog.Root,
    wrapperProps: { open: true },
    skipHydration: true,
  }));

  it('throws a descriptive error when a portaled part is rendered without <Dialog.Portal>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => {
        render(DialogPortalHost, { scenario: 'missing-portal' });
      }).toThrow('Base UI: <Dialog.Portal> is missing.');
    } finally {
      errorSpy.mockRestore();
    }
  });
});
