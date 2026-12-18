import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { renderAndHydrate } from '../../test/hydrate.js';
import { makeRect } from '../__fixtures__/test-utils.js';
import SliderThumbHost from './__fixtures__/SliderThumbHost.svelte';

function mockRuntimeLocale(locale: string) {
  const NumberFormat = Intl.NumberFormat;
  const spy = vi
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(function MockNumberFormat(requestedLocale, options) {
      return new NumberFormat(requestedLocale ?? locale, options);
    });
  onTestFinished(() => spy.mockRestore());
}

describe('<Slider.Thumb />', () => {
  describeConformance(Slider.Thumb, () => ({
    wrapper: Slider.Root,
    refInstanceof: window.HTMLDivElement,
  }));

  it('adds data-disabled when only the thumb is disabled', () => {
    render(SliderThumbHost, { scenario: 'thumb-disabled-only' });

    expect(screen.getByTestId('thumb')).toHaveAttribute('data-disabled');
  });

  it('sets the thumb index data attribute', () => {
    render(SliderThumbHost, { scenario: 'index-attr' });

    expect(screen.getByTestId('thumb')).toHaveAttribute('data-index', '0');
  });

  describe('ARIA attributes', () => {
    it.each([
      { attr: 'aria-label' as const },
      { attr: 'aria-labelledby' as const },
      { attr: 'aria-describedby' as const },
      { attr: 'aria-valuetext' as const },
    ])('forwards $attr to the input', ({ attr }) => {
      render(SliderThumbHost, { scenario: 'aria-attr', ariaAttr: attr });
      expect(screen.getByRole('slider')).toHaveAttribute(attr, 'test');
    });

    it('prefers getAriaValueText over a direct aria-valuetext prop', () => {
      render(SliderThumbHost, { scenario: 'aria-valuetext-precedence' });
      expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '50 percent');
    });

    it('formats aria-valuetext with en-US until hydrated, then with the runtime locale', async () => {
      const format = { maximumFractionDigits: 1 };
      mockRuntimeLocale('de-DE');

      const result = await renderAndHydrate({
        component: SliderThumbHost,
        props: {
          scenario: 'ssr-format-locale',
          format,
        },
      });
      try {
        expect(result.ssrHtml).toContain(
          `aria-valuetext="${(1000).toLocaleString('en-US', format)}"`,
        );
        expect(screen.getByRole('slider')).toHaveAttribute(
          'aria-valuetext',
          (1000).toLocaleString('de-DE', format),
        );
      } finally {
        result.cleanup();
      }
    });
  });

  describe('prop: onkeydown', () => {
    it('forwards key events that the slider does not handle', () => {
      const handleKeyDown = vi.fn();
      render(SliderThumbHost, { scenario: 'keydown', onkeydown: handleKeyDown });

      const slider = screen.getByRole('slider');
      slider.focus();
      fireEvent.keyDown(slider, { key: 'Enter' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
    });

    it.each([{ key: 'ArrowRight' }, { key: 'PageUp' }])(
      'forwards handled $key key events',
      ({ key }) => {
        const handleKeyDown = vi.fn();
        render(SliderThumbHost, { scenario: 'keydown', onkeydown: handleKeyDown });

        const slider = screen.getByRole('slider');
        slider.focus();
        fireEvent.keyDown(slider, { key });

        expect(handleKeyDown).toHaveBeenCalledTimes(1);
      },
    );

    it('allows preventing the internal key handling', () => {
      const handleKeyDown = vi.fn((event: KeyboardEvent) => {
        event.preventDefault();
      });

      render(SliderThumbHost, { scenario: 'keydown', onkeydown: handleKeyDown });

      const slider = screen.getByRole('slider');
      slider.focus();
      fireEvent.keyDown(slider, { key: 'ArrowRight' });

      expect(handleKeyDown).toHaveBeenCalledTimes(1);
      expect(slider).toHaveAttribute('aria-valuenow', '50');
    });

    it('does not commit NaN when more thumbs are rendered than values', () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();

      render(SliderThumbHost, {
        scenario: 'extra-thumbs',
        onValueChange,
        onValueCommitted,
      });

      const extraThumb = screen.getAllByRole('slider')[2]!;
      extraThumb.focus();
      fireEvent.keyDown(extraThumb, { key: 'ArrowRight' });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(onValueCommitted).not.toHaveBeenCalled();
    });
  });

  describe('events', () => {
    describe('change', () => {
      it('handles change events', () => {
        const handleValueChange = vi.fn();
        render(SliderThumbHost, { scenario: 'change', onValueChange: handleValueChange });

        const slider = screen.getByRole('slider');
        expect(slider).toHaveAttribute('aria-valuenow', '50');
        fireEvent.change(slider, { target: { value: '51' } });
        expect(handleValueChange.mock.calls.length).toBe(1);
        expect(slider).toHaveAttribute('aria-valuenow', '51');
      });

      it('does not change the value beyond min and max', () => {
        const handleValueChange = vi.fn();
        render(SliderThumbHost, { scenario: 'change-bounds', onValueChange: handleValueChange });

        const slider = screen.getByRole('slider');
        expect(slider).toHaveAttribute('aria-valuenow', '50');

        fireEvent.change(slider, { target: { value: '30' } });
        expect(slider).toHaveAttribute('aria-valuenow', '40');
        expect(handleValueChange.mock.calls.length).toBe(1);
        fireEvent.change(slider, { target: { value: '30' } });
        expect(handleValueChange.mock.calls.length).toBe(1);

        fireEvent.change(slider, { target: { value: '70' } });
        expect(slider).toHaveAttribute('aria-valuenow', '60');
        expect(handleValueChange.mock.calls.length).toBe(2);
        fireEvent.change(slider, { target: { value: '70' } });
        expect(handleValueChange.mock.calls.length).toBe(2);
      });

      it('handles non-integer values', () => {
        const handleValueChange = vi.fn();
        render(SliderThumbHost, {
          scenario: 'change-non-integer',
          onValueChange: handleValueChange,
        });

        const slider = screen.getByRole('slider');
        expect(slider).toHaveAttribute('aria-valuenow', '50');
        expect(slider).toHaveAttribute('step', '1e-8');

        fireEvent.change(slider, { target: { value: '51.1' } });
        expect(slider).toHaveAttribute('aria-valuenow', '51.1');

        fireEvent.change(slider, { target: { value: '0.00000005' } });
        expect(slider).toHaveAttribute('aria-valuenow', '5e-8');

        fireEvent.change(slider, { target: { value: '1e-7' } });
        expect(slider).toHaveAttribute('aria-valuenow', '1e-7');
      });
    });
  });

  describe('prop: tabIndex', () => {
    it('does not apply tabIndex to the thumb element by default', () => {
      render(SliderThumbHost, { scenario: 'tabindex' });

      expect(screen.getByTestId('thumb')).not.toHaveAttribute('tabindex');
      expect(screen.getByRole('slider')).toHaveProperty('tabIndex', 0);
    });

    it('can be removed from the tab sequence', async () => {
      const user = userEvent.setup();
      render(SliderThumbHost, { scenario: 'tabindex', tabIndex: -1 });

      expect(screen.getByRole('slider')).toHaveProperty('tabIndex', -1);
      expect(document.body).toHaveFocus();
      await user.keyboard('[Tab]');
      expect(document.body).toHaveFocus();
    });
  });

  describe('prop: children', () => {
    it('renders the nested input as a sibling to children', () => {
      render(SliderThumbHost, { scenario: 'children-sibling' });

      const thumb = screen.getByTestId('thumb');
      expect(thumb.querySelector('input[type="range"]')).toBe(screen.getByRole('slider'));
      expect(thumb.querySelector('[data-testid="child"]')).toBe(screen.getByTestId('child'));
    });

    it('renders the nested input when using the render snippet', () => {
      render(SliderThumbHost, { scenario: 'children-render-snippet' });

      const thumb = screen.getByTestId('thumb');
      expect(thumb.querySelector('input[type="range"]')).toBe(screen.getByRole('slider'));
      expect(thumb.querySelector('[data-testid="child"]')).toBe(screen.getByTestId('child'));
    });
  });

  describe('prop: inputRef', () => {
    it('can focus the input element', async () => {
      const user = userEvent.setup();
      render(SliderThumbHost, { scenario: 'input-ref' });

      expect(document.body).toHaveFocus();
      await user.click(screen.getByText('Button'));
      expect(screen.getByRole('slider')).toHaveFocus();
    });
  });

  it('preserves the grab offset when dragging a vertical thumb', () => {
    const onValueChange = vi.fn();

    render(SliderThumbHost, { scenario: 'vertical-grab-offset', onValueChange });

    const control = screen.getByTestId('control');
    const thumb = screen.getByTestId('thumb');
    vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(makeRect(0, 0, 10, 100));
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(makeRect(0, 40, 10, 20));

    fireEvent.pointerDown(thumb, { button: 0, buttons: 1, clientX: 5, clientY: 60 });
    fireEvent.pointerMove(document.body, { buttons: 1, clientX: 5, clientY: 80 });

    expect(onValueChange).toHaveBeenLastCalledWith(
      30,
      expect.objectContaining({ activeThumbIndex: 0, reason: 'drag' }),
    );
  });

  describe('stacking order', () => {
    it('relies on DOM order before any thumb is used', () => {
      render(SliderThumbHost, { scenario: 'stacking-order' });

      expect(screen.getByTestId('thumb-0').style.zIndex).toBe('');
      expect(screen.getByTestId('thumb-1').style.zIndex).toBe('');
    });

    it('keeps the most recently active thumb on top after focus moves away', async () => {
      const user = userEvent.setup();
      render(SliderThumbHost, { scenario: 'stacking-order' });

      const thumb0 = screen.getByTestId('thumb-0');
      const thumb1 = screen.getByTestId('thumb-1');

      await user.keyboard('[Tab]');
      expect(screen.getAllByRole('slider')[0]).toHaveFocus();
      expect(thumb0.style.zIndex).toBe('2');

      await user.keyboard('[Tab]');
      expect(screen.getAllByRole('slider')[1]).toHaveFocus();
      expect(thumb1.style.zIndex).toBe('2');

      await user.keyboard('[Tab]');
      expect(document.body).toHaveFocus();
      expect(thumb1.style.zIndex).toBe('1');
      expect(thumb0.style.zIndex).toBe('');
    });
  });
});
