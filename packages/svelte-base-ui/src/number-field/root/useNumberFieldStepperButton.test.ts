import { afterEach, beforeEach, expect, vi, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { CHANGE_VALUE_TICK_DELAY, START_AUTO_CHANGE_DELAY } from '../utils/constants.js';
import type { NumberFieldRootChangeEventDetails, NumberFieldRootProps } from '../types.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';

interface StepperCase {
  name: string;
  isIncrement: boolean;
  label: string;
  steps: { 1: string; 2: string; 4: string; 5: string };
  fromDirty100: string;
  fromFractional: [number, number];
  boundary: { props: Omit<NumberFieldRootProps, 'children'>; value: number };
  canceledDirtyStepValues: number[];
  snappedDirtyStep: number;
}

const cases: StepperCase[] = [
  {
    name: 'NumberField.Increment',
    isIncrement: true,
    label: 'Increase',
    steps: { 1: '1', 2: '2', 4: '4', 5: '5' },
    fromDirty100: '101',
    fromFractional: [2.23456, 3.23456],
    boundary: { props: { defaultValue: 9, max: 10 }, value: 10 },
    canceledDirtyStepValues: [100, 100, 1],
    snappedDirtyStep: 8,
  },
  {
    name: 'NumberField.Decrement',
    isIncrement: false,
    label: 'Decrease',
    steps: { 1: '-1', 2: '-2', 4: '-4', 5: '-5' },
    fromDirty100: '99',
    fromFractional: [0.23456, -0.76544],
    boundary: { props: { defaultValue: -9, min: -10 }, value: -10 },
    canceledDirtyStepValues: [100, 100, -1],
    snappedDirtyStep: 6,
  },
];

describe('useNumberFieldStepperButton', () => {
  describe.each(cases)(
    '<$name />',
    ({
      isIncrement,
      label,
      steps,
      fromDirty100,
      fromFractional,
      boundary,
      canceledDirtyStepValues,
      snappedDirtyStep,
    }: StepperCase) => {
      const stepperFlags = isIncrement ? { withIncrement: true } : { withDecrement: true };

      function renderField(rootProps: Omit<NumberFieldRootProps, 'children'> = {}) {
        return render(NumberFieldTestHost, {
          rootProps: { defaultValue: 0, ...rootProps },
          ...stepperFlags,
        });
      }

      describe('ARIA attributes', () => {
        it(`has the ${label} label`, () => {
          render(NumberFieldTestHost, {
            withInput: false,
            ...stepperFlags,
          });
          expect(screen.getByRole('button')).toHaveAccessibleName(label);
        });

        it('exposes aria-controls on the stepper', () => {
          renderField({ readOnly: true });
          const input = screen.getByRole('textbox');
          expect(screen.getByRole('button')).toHaveAttribute('aria-controls', input.id);
        });
      });

      describe('click', () => {
        it('seeds an empty field with 0', async () => {
          renderField({ defaultValue: undefined });
          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue('0');
        });

        it('steps once from defaultValue=0', async () => {
          renderField();
          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue(steps[1]);
        });

        it('seeds an empty fully-negative range in range on the first step', async () => {
          renderField({ defaultValue: undefined, min: -10, max: -5 });
          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue('-5');
        });

        it('seeds an empty field in range without directional snapping', async () => {
          renderField({ defaultValue: undefined, min: -10, max: -5, step: 2, snapOnStep: true });
          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue('-5');
        });

        it('only calls onValueChange once per step', async () => {
          const handleValueChange = vi.fn();
          const user = userEvent.setup();
          renderField({ defaultValue: undefined, onValueChange: handleValueChange });

          const button = screen.getByRole('button');

          await user.click(button);
          expect(handleValueChange.mock.calls.length).toBe(1);

          await user.click(button);
          expect(handleValueChange.mock.calls.length).toBe(2);
        });

        it('steps from the value set by an external controlled update', async () => {
          const user = userEvent.setup();
          render(NumberFieldTestHost, {
            valueMode: 'controlled-self',
            initialValue: null,
            externalButtonValue: 1.23456,
            ...stepperFlags,
          });

          const input = screen.getByRole('textbox');

          await user.click(screen.getByText('external'));
          expect(input).toHaveValue((1.23456).toLocaleString());

          await user.click(screen.getByLabelText(label));
          expect(input).toHaveValue(fromFractional[0].toLocaleString());
        });

        it('steps uncontrolled defaultValue from numeric state, not rounded display text', async () => {
          const onValueChange = vi.fn();
          const user = userEvent.setup();
          renderField({ defaultValue: 1.23456, onValueChange });

          const input = screen.getByRole('textbox');
          expect(input).toHaveValue((1.23456).toLocaleString());

          await user.click(screen.getByLabelText(label));

          expect(onValueChange.mock.calls.map((call: unknown[]) => call[0])).toEqual([
            fromFractional[0],
          ]);
          expect(input).toHaveValue(fromFractional[0].toLocaleString());
        });

        it('steps from numeric state after typed precision is formatted on blur', async () => {
          const onValueChange = vi.fn();
          const user = userEvent.setup();
          renderField({ defaultValue: undefined, onValueChange });

          const input = screen.getByRole('textbox');
          const button = screen.getByLabelText(label);

          await user.click(input);
          await user.keyboard('1.23456');
          await fireEvent.blur(input);

          expect(input).toHaveValue((1.23456).toLocaleString());

          await user.click(button);
          expect(input).toHaveValue(fromFractional[0].toLocaleString());

          await user.click(button);
          expect(onValueChange.mock.lastCall?.[0]).toBe(fromFractional[1]);
          expect(input).toHaveValue(fromFractional[1].toLocaleString());
        });

        it('does not commit a stale value when a synced step is canceled after an external change', async () => {
          const onValueCommitted = vi.fn();
          let cancelNextChange = false;

          render(NumberFieldTestHost, {
            valueMode: 'controlled-self',
            initialValue: 0,
            externalButtonValue: 10,
            rootProps: {
              onValueChange: (_val: number | null, details: NumberFieldRootChangeEventDetails) => {
                if (cancelNextChange) {
                  details.cancel();
                }
              },
              onValueCommitted,
            },
            ...stepperFlags,
          });

          const button = screen.getByLabelText(label);

          await fireEvent.click(button);
          expect(onValueCommitted.mock.calls.length).toBe(1);
          expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

          await fireEvent.click(screen.getByText('external'));

          cancelNextChange = true;
          await fireEvent.click(button);

          expect(onValueCommitted.mock.calls.length).toBe(1);
        });
      });

      describe('dirty input', () => {
        it('steps when input is dirty but not blurred (click)', async () => {
          renderField();

          const input = screen.getByRole('textbox');
          input.focus();

          await fireEvent.input(input, { target: { value: '100' } });
          await fireEvent.click(screen.getByRole('button'));

          expect(input).toHaveValue(fromDirty100);
        });

        it('steps when input is dirty but not blurred (pointerdown)', async () => {
          renderField();

          const input = screen.getByRole('textbox');
          input.focus();

          await fireEvent.input(input, { target: { value: '100' } });
          await fireEvent.pointerDown(screen.getByRole('button'));

          expect(input).toHaveValue(fromDirty100);
        });

        it('ignores non-primary pointer buttons', async () => {
          const onValueChange = vi.fn();

          render(NumberFieldTestHost, {
            valueMode: 'controlled-prop',
            controlledValue: 0,
            rootProps: { onValueChange },
            ...stepperFlags,
          });

          const input = screen.getByRole('textbox');
          input.focus();

          await fireEvent.input(input, { target: { value: '100' } });
          onValueChange.mockClear();

          await fireEvent.pointerDown(screen.getByRole('button'), { button: 1 });

          expect(onValueChange).not.toHaveBeenCalled();
          expect(input).toHaveValue('100');
        });

        it('does not step or commit when the dirty-input sync is canceled', async () => {
          const onValueChange = vi.fn(
            (_value: number | null, details: NumberFieldRootChangeEventDetails) => details.cancel(),
          );
          const onValueCommitted = vi.fn();

          renderField({ onValueChange, onValueCommitted });

          const input = screen.getByRole('textbox');
          input.focus();

          await fireEvent.input(input, { target: { value: '100' } });
          await fireEvent.click(screen.getByRole('button'));

          expect(onValueChange.mock.calls.map((call: unknown[]) => call[0])).toEqual(
            canceledDirtyStepValues,
          );
          expect(input).toHaveValue('100');
          expect(onValueCommitted).not.toHaveBeenCalled();
        });

        it('does not emit a snapped intermediate when committing dirty text before a step', async () => {
          const onValueChange = vi.fn();
          renderField({ step: 2, snapOnStep: true, onValueChange });

          const input = screen.getByRole('textbox');
          input.focus();

          await fireEvent.input(input, { target: { value: '7' } });
          onValueChange.mockClear();
          await fireEvent.click(screen.getByRole('button'));

          expect(onValueChange.mock.calls.map((call: unknown[]) => call[0])).toEqual([
            snappedDirtyStep,
          ]);
          expect(input).toHaveValue(String(snappedDirtyStep));
        });
      });

      describe('touch', () => {
        it('treats pen pointer as touch-like', async () => {
          renderField();

          await fireEvent.pointerDown(screen.getByRole('button'), {
            pointerType: 'pen',
            button: 0,
          });

          expect(document.activeElement).toBe(document.body);
        });

        it.each([
          { order: 'click before touchend', clickFirst: true },
          { order: 'touchend before click', clickFirst: false },
        ])(
          'always steps on quick touch ($order, before TOUCH_TIMEOUT)',
          async ({ clickFirst }: { order: string; clickFirst: boolean }) => {
            renderField();

            const button = screen.getByRole('button');
            const input = screen.getByRole('textbox');

            async function tap() {
              await fireEvent.pointerDown(button, { pointerType: 'touch' });
              if (clickFirst) {
                await fireEvent.click(button, { detail: 1 });
                await fireEvent.touchEnd(button);
              } else {
                await fireEvent.touchEnd(button);
                await fireEvent.click(button, { detail: 1 });
              }
            }

            await fireEvent.touchStart(button);
            await fireEvent.mouseEnter(button);
            await tap();

            expect(input).toHaveValue(steps[1]);

            await fireEvent.touchStart(button);
            await tap();

            expect(input).toHaveValue(steps[2]);
          },
        );
      });

      describe('press and hold', () => {
        beforeEach(() => {
          vi.useFakeTimers();
        });

        afterEach(() => {
          vi.useRealTimers();
        });

        async function holdForThreeTicks() {
          await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
        }

        it('steps continuously when holding pointerdown', async () => {
          renderField();

          const button = screen.getByRole('button');
          const input = screen.getByRole('textbox');

          await fireEvent.pointerDown(button);
          expect(input).toHaveValue(steps[1]);

          await holdForThreeTicks();
          expect(input).toHaveValue(steps[4]);

          await fireEvent.pointerUp(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(steps[4]);
        });

        it('does not step twice with pointerdown and click', async () => {
          renderField();

          const button = screen.getByRole('button');

          await fireEvent.pointerDown(button);
          await fireEvent.pointerUp(button);
          await fireEvent.click(button, { detail: 1 });

          expect(screen.getByRole('textbox')).toHaveValue(steps[1]);
        });

        it('stops calling onValueChange once the boundary is reached', async () => {
          const handleValueChange = vi.fn();
          renderField({ ...boundary.props, onValueChange: handleValueChange });

          const button = screen.getByRole('button');
          const input = screen.getByRole('textbox');

          await fireEvent.pointerDown(button);

          expect(input).toHaveValue(String(boundary.value));
          expect(handleValueChange.mock.calls.length).toBe(1);

          await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(String(boundary.value));
          expect(handleValueChange.mock.calls.length).toBe(1);

          await fireEvent.pointerUp(button);
        });

        it('commits on release after a hold reaches the boundary', async () => {
          const onValueCommitted = vi.fn();
          renderField({ ...boundary.props, onValueCommitted });

          const button = screen.getByRole('button');

          await fireEvent.pointerDown(button);
          await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(screen.getByRole('textbox')).toHaveValue(String(boundary.value));
          expect(onValueCommitted).not.toHaveBeenCalled();

          await fireEvent.pointerUp(button);

          expect(onValueCommitted.mock.calls.length).toBe(1);
          expect(onValueCommitted.mock.lastCall?.[0]).toBe(boundary.value);
        });

        it('does not commit a stale value when the first hold tick is canceled after dirty input', async () => {
          const onValueCommitted = vi.fn();
          let cancelNextChange = false;

          render(NumberFieldTestHost, {
            valueMode: 'controlled-self',
            initialValue: 0,
            externalButtonValue: 10,
            rootProps: {
              onValueChange: (
                _nextValue: number | null,
                details: NumberFieldRootChangeEventDetails,
              ) => {
                if (cancelNextChange) {
                  details.cancel();
                  cancelNextChange = false;
                }
              },
              onValueCommitted,
            },
            ...stepperFlags,
          });

          const button = screen.getByLabelText(label);
          const input = screen.getByRole('textbox');

          await fireEvent.click(button);
          expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

          await fireEvent.click(screen.getByText('external'));
          expect(input).toHaveValue('10');

          await fireEvent.focus(input);
          await fireEvent.input(input, { target: { value: '-' } });
          expect(input).toHaveValue('-');

          cancelNextChange = true;
          await fireEvent.pointerDown(button);
          await fireEvent.pointerUp(button);

          expect(onValueCommitted.mock.calls.length).toBe(2);
          expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
        });

        it('stops stepping after mouseleave', async () => {
          renderField();

          const button = screen.getByRole('button');
          const input = screen.getByRole('textbox');

          await fireEvent.pointerDown(button);
          expect(input).toHaveValue(steps[1]);

          await holdForThreeTicks();
          expect(input).toHaveValue(steps[4]);

          await fireEvent.mouseLeave(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(steps[4]);
        });

        it('starts stepping again after mouseleave then mouseenter', async () => {
          renderField();

          const button = screen.getByRole('button');
          const input = screen.getByRole('textbox');

          await fireEvent.pointerDown(button);
          expect(input).toHaveValue(steps[1]);

          await holdForThreeTicks();
          expect(input).toHaveValue(steps[4]);

          await fireEvent.mouseLeave(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          expect(input).toHaveValue(steps[4]);

          await fireEvent.mouseEnter(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(steps[5]);
        });

        it('does not start stepping again after mouseleave then mouseenter after pointerup', async () => {
          renderField();

          const button = screen.getByRole('button');
          const input = screen.getByRole('textbox');

          await fireEvent.pointerDown(button);
          expect(input).toHaveValue(steps[1]);

          await holdForThreeTicks();
          expect(input).toHaveValue(steps[4]);

          await fireEvent.pointerUp(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          expect(input).toHaveValue(steps[4]);

          await fireEvent.mouseLeave(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          expect(input).toHaveValue(steps[4]);

          await fireEvent.mouseEnter(button);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(steps[4]);
        });

        it('cancels an active mouse press-and-hold interaction when disabled', async () => {
          const { rerender } = render(NumberFieldTestHost, {
            rootProps: { defaultValue: 0, disabled: false },
            ...stepperFlags,
          });

          const input = screen.getByRole('textbox');
          const button = screen.getByRole('button', { name: label });

          await fireEvent.pointerDown(button, { button: 0, pointerType: 'mouse' });
          expect(input).toHaveValue(steps[1]);

          await rerender({
            rootProps: { defaultValue: 0, disabled: true },
            ...stepperFlags,
          });

          await vi.advanceTimersByTimeAsync(START_AUTO_CHANGE_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);
          await vi.advanceTimersByTimeAsync(CHANGE_VALUE_TICK_DELAY);

          expect(input).toHaveValue(steps[1]);

          await rerender({
            rootProps: { defaultValue: 0, disabled: false },
            ...stepperFlags,
          });
          await fireEvent.mouseLeave(button);
          await fireEvent.mouseEnter(button);

          expect(input).toHaveValue(steps[1]);
        });

        it('cancels the compatibility click from a touch press when disabled', async () => {
          const { rerender } = render(NumberFieldTestHost, {
            rootProps: { defaultValue: 0, disabled: false },
            ...stepperFlags,
          });

          const input = screen.getByRole('textbox');
          const button = screen.getByRole('button', { name: label });

          await fireEvent.touchStart(button);
          await fireEvent.pointerDown(button, { pointerType: 'touch' });

          await rerender({
            rootProps: { defaultValue: 0, disabled: true },
            ...stepperFlags,
          });
          await rerender({
            rootProps: { defaultValue: 0, disabled: false },
            ...stepperFlags,
          });

          await fireEvent.pointerUp(button, { pointerType: 'touch' });
          await fireEvent.touchEnd(button);
          await fireEvent.mouseEnter(button);
          await fireEvent.click(button, { detail: 1 });

          expect(input).toHaveValue('0');
        });

        it('removes the global release listener when unmounted during a hold', async () => {
          const addEventListener = vi.spyOn(window, 'addEventListener');
          const removeEventListener = vi.spyOn(window, 'removeEventListener');

          try {
            const { rerender } = render(NumberFieldTestHost, {
              mounted: true,
              rootProps: { defaultValue: 0 },
              ...stepperFlags,
            });
            await fireEvent.pointerDown(screen.getByRole('button'));

            const pointerUpListener = addEventListener.mock.calls.find(
              ([type]: [string, ...unknown[]]) => type === 'pointerup',
            );
            expect(pointerUpListener).toBeDefined();

            await rerender({
              mounted: false,
              rootProps: { defaultValue: 0 },
              ...stepperFlags,
            });

            expect(removeEventListener).toHaveBeenCalledWith('pointerup', pointerUpListener?.[1], {
              once: true,
            });
          } finally {
            addEventListener.mockRestore();
            removeEventListener.mockRestore();
          }
        });
      });

      describe('disabled and read-only states', () => {
        it('does not step when readOnly', async () => {
          renderField({ defaultValue: undefined, readOnly: true });

          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue('');
        });

        it('does not step when root is disabled', async () => {
          const handleValueChange = vi.fn();
          renderField({
            defaultValue: undefined,
            disabled: true,
            onValueChange: handleValueChange,
          });

          await fireEvent.click(screen.getByRole('button'));
          expect(screen.getByRole('textbox')).toHaveValue('');
          expect(handleValueChange.mock.calls.length).toBe(0);
        });

        it('does not step when the button is disabled', async () => {
          const handleValueChange = vi.fn();
          render(NumberFieldTestHost, {
            rootProps: { defaultValue: 0, onValueChange: handleValueChange },
            ...stepperFlags,
            ...(isIncrement
              ? { incrementProps: { disabled: true } }
              : { decrementProps: { disabled: true } }),
          });
          const input = screen.getByRole('textbox');
          const button = screen.getByRole('button');
          expect(button).toHaveAttribute('disabled');
          expect(input).toHaveValue('0');

          await fireEvent.pointerDown(button);
          expect(handleValueChange.mock.calls.length).toBe(0);
          expect(input).toHaveValue('0');
        });

        it.each([
          { scenario: 'root is disabled', rootDisabled: true, buttonDisabled: false },
          { scenario: 'button is disabled', rootDisabled: false, buttonDisabled: true },
        ])(
          'passes disabled state to className when $scenario',
          ({
            rootDisabled,
            buttonDisabled,
          }: {
            rootDisabled: boolean;
            buttonDisabled: boolean;
          }) => {
            const classNameSpy = vi.fn((_state: unknown) => '');
            render(NumberFieldTestHost, {
              rootProps: { disabled: rootDisabled },
              ...stepperFlags,
              ...(isIncrement
                ? { incrementProps: { disabled: buttonDisabled, class: classNameSpy } }
                : { decrementProps: { disabled: buttonDisabled, class: classNameSpy } }),
            });

            expect(classNameSpy.mock.lastCall?.[0]).toHaveProperty('disabled', true);
          },
        );
      });
    },
  );
});
