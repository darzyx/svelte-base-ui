import { expect, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { NumberField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import type { NumberFieldRootProps } from '../types.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

let currentPos = { clientX: 0, clientY: 0 };

function createPointerDownEvent(elm: HTMLElement) {
  const box = elm.getBoundingClientRect();
  const centerX = box.left + box.width / 2;
  const centerY = box.top + box.height / 2;
  currentPos = { clientX: centerX, clientY: centerY };
  return new PointerEvent('pointerdown', {
    bubbles: true,
    ...currentPos,
  });
}

describe('<NumberField.ScrubArea />', () => {
  describeConformance(NumberField.ScrubArea, () => ({
    refInstanceof: HTMLSpanElement,
    wrapper: NumberField.Root,
  }));

  it('has presentation role', () => {
    render(NumberFieldTestHost, { withInput: false, withScrubArea: true });
    expect(screen.queryByRole('presentation')).not.toBe(null);
  });

  describe('touch input', () => {
    function createTouch(target: EventTarget) {
      if (typeof Touch === 'function') {
        return new Touch({ identifier: 1, target, clientX: 0, clientY: 0 });
      }
      return { clientX: 0, clientY: 0 };
    }

    function renderScrubArea() {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0 },
        withScrubArea: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
      });
      return { scrubArea: screen.getByTestId('scrub-area') };
    }

    it('blocks scrolling for a single-touch scrub', async () => {
      const { scrubArea } = renderScrubArea();
      const notCanceled = await fireEvent.touchStart(scrubArea, {
        touches: [createTouch(scrubArea)],
      });
      expect(notCanceled).toBe(false);
    });

    it('leaves multi-touch gestures such as pinch-zoom to the browser', async () => {
      const { scrubArea } = renderScrubArea();
      const notCanceled = await fireEvent.touchStart(scrubArea, {
        touches: [createTouch(scrubArea), createTouch(scrubArea)],
      });
      expect(notCanceled).toBe(true);
    });
  });

  describe('pointerdown guards', () => {
    function renderScrubArea(props?: Omit<NumberFieldRootProps, 'children'>) {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 0, 'data-testid': 'root', ...props },
        withScrubArea: true,
        withScrubAreaCursor: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
      });
      return {
        scrubArea: screen.getByTestId('scrub-area'),
        root: screen.getByTestId('root'),
      };
    }

    it('ignores non-primary pointer buttons', () => {
      const { scrubArea, root } = renderScrubArea();

      scrubArea.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 1 }));

      expect(root).not.toHaveAttribute('data-scrubbing');
    });

    it('does not start scrubbing when the field is read-only', () => {
      const { scrubArea, root } = renderScrubArea({ readOnly: true });

      scrubArea.dispatchEvent(createPointerDownEvent(scrubArea));

      expect(root).not.toHaveAttribute('data-scrubbing');
    });

    it('keeps a selection the consumer sets in onFocus when a mouse press focuses the input', () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 100 },
        inputProps: {
          onfocus: (event: FocusEvent & { currentTarget: HTMLInputElement }) =>
            event.currentTarget.select(),
        },
        withScrubArea: true,
        scrubAreaProps: { 'data-testid': 'scrub-area' },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');

      screen
        .getByTestId('scrub-area')
        .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));

      expect(input).toHaveFocus();
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(input.value.length);
    });
  });
});
