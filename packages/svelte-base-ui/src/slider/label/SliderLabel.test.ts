import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { mount, unmount as unmountSvelte } from 'svelte';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SliderLabelHost from './__fixtures__/SliderLabelHost.svelte';

describe('<Slider.Label />', () => {
  describeConformance(Slider.Label, () => ({
    wrapper: Slider.Root,
    wrapperProps: { defaultValue: 50 },
    refInstanceof: window.HTMLDivElement,
  }));

  it('focuses the registered thumb when composed within a Field', async () => {
    const user = userEvent.setup();
    render(SliderLabelHost, { scenario: 'field-unrelated-range' });

    await user.click(screen.getByTestId('label'));

    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveFocus();
    expect(screen.getByRole('slider', { name: 'Unrelated range' })).not.toHaveFocus();
  });

  it('focuses the thumb in its shadow root when the outer document has a matching ID', async () => {
    const user = userEvent.setup();
    const host = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);
    document.body.appendChild(host);

    try {
      const { unmount } = render(SliderLabelHost, {
        scenario: 'shadow-portal-field',
        portalTarget: container,
      });

      try {
        const thumb = within(container).getByRole('slider', { name: 'Volume' });
        const unrelatedControl = screen.getByRole('textbox', { name: 'Unrelated control' });
        expect(thumb.id).not.toBe('');
        unrelatedControl.id = thumb.id;

        await user.click(within(container).getByText('Volume'));

        expect(shadowRoot.activeElement).toBe(thumb);
        expect(unrelatedControl).not.toHaveFocus();
      } finally {
        unmount();
      }
    } finally {
      host.remove();
    }
  });

  it('focuses a thumb in the light DOM from a label in a shadow root', async () => {
    const user = userEvent.setup();
    const host = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);
    document.body.appendChild(host);

    try {
      const { unmount } = render(SliderLabelHost, {
        scenario: 'shadow-label-light-thumb',
        portalTarget: container,
      });

      try {
        await user.click(within(container).getByText('Volume'));

        expect(screen.getAllByRole('slider')[1]).toHaveFocus();
      } finally {
        unmount();
      }
    } finally {
      host.remove();
    }
  });

  it('does not throw when the label is clicked in a detached root', () => {
    const container = document.createElement('div');
    const instance = mount(SliderLabelHost, {
      target: container,
      props: { scenario: 'detached-field' },
    });

    const errors: ErrorEvent[] = [];
    function handleError(event: ErrorEvent) {
      event.preventDefault();
      errors.push(event);
    }
    window.addEventListener('error', handleError);

    try {
      within(container).getByText('Volume').click();
      expect(errors).toHaveLength(0);
    } finally {
      window.removeEventListener('error', handleError);
      void unmountSvelte(instance);
    }
  });

  it('does nothing when a Field slider has no thumb to focus', async () => {
    const user = userEvent.setup();
    render(SliderLabelHost, { scenario: 'no-thumb' });

    await user.click(screen.getByTestId('label'));

    expect(document.body).toHaveFocus();
  });

  describe('prop: render', () => {
    it('labels the thumb with the id of the render element', () => {
      render(SliderLabelHost, { scenario: 'render-custom-id' });

      expect(screen.getByText('Volume')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('slider')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render element removes it', () => {
      render(SliderLabelHost, { scenario: 'render-remove-id' });

      expect(screen.getByText('Volume')).not.toHaveAttribute('id');
      expect(screen.getByRole('slider')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
