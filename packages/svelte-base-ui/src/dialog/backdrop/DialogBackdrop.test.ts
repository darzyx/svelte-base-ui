import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogBackdropHost from './__fixtures__/DialogBackdropHost.svelte';

describe('<Dialog.Backdrop />', () => {
  describeConformance(Dialog.Backdrop, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: Dialog.Root,
    wrapperProps: { open: true, modal: false },
  }));

  it('has role="presentation"', async () => {
    render(DialogBackdropHost, { scenario: 'role' });

    expect(screen.getByTestId('backdrop')).toHaveAttribute('role', 'presentation');
  });

  describe('prop: forceRender', () => {
    it('renders only the root backdrop by default', async () => {
      render(DialogBackdropHost, { scenario: 'nested-default' });

      expect(screen.getByTestId('root-backdrop')).not.toBe(null);
      expect(screen.queryByTestId('nested-backdrop')).toBe(null);
    });

    it('always renders by default when not nested', async () => {
      render(DialogBackdropHost, { scenario: 'non-nested' });

      expect(screen.getByTestId('backdrop')).not.toBe(null);
    });

    it('renders only the root backdrop with multiple nesting levels', async () => {
      render(DialogBackdropHost, { scenario: 'multi-level-default' });

      expect(screen.getByTestId('level-1-backdrop')).not.toBe(null);
      expect(screen.queryByTestId('level-2-backdrop')).toBe(null);
      expect(screen.queryByTestId('level-3-backdrop')).toBe(null);
    });

    it('always renders when true', async () => {
      render(DialogBackdropHost, { scenario: 'multi-level-force' });

      expect(screen.getByTestId('level-1-backdrop')).not.toBe(null);
      expect(screen.getByTestId('level-2-backdrop')).not.toBe(null);
      expect(screen.getByTestId('level-3-backdrop')).not.toBe(null);
    });
  });
});
