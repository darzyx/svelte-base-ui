import { expect, vi, describe, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

interface StepperBrowserCase {
  name: string;
  isIncrement: boolean;
  label: string;
  step1: number;
}

const cases: StepperBrowserCase[] = [
  { name: 'NumberField.Increment', isIncrement: true, label: 'Increase', step1: 1 },
  { name: 'NumberField.Decrement', isIncrement: false, label: 'Decrease', step1: -1 },
];

describe('useNumberFieldStepperButton (browser)', () => {
  describe.each(cases)(
    '<$name />',
    ({ isIncrement, label, step1 }: StepperBrowserCase) => {
      it('fires onValueCommitted once on first soft tap (touch)', async () => {
        const onValueCommitted = vi.fn();
        const screen = await render(NumberFieldTestHost, {
          rootProps: { defaultValue: 0, onValueCommitted },
          ...(isIncrement ? { withIncrement: true } : { withDecrement: true }),
        });

        const button = screen.getByLabelText(label).element() as HTMLButtonElement;

        button.dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }));
        button.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            cancelable: true,
            pointerType: 'touch',
            button: 0,
          }),
        );
        button.dispatchEvent(new Event('touchend', { bubbles: true, cancelable: true }));
        button.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
        button.dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
        );

        expect(onValueCommitted.mock.calls.length).toBe(1);
        expect(onValueCommitted.mock.calls[0]?.[0]).toBe(step1);
      });
    },
  );
});
