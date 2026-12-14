import { clamp } from '../utils/clamp.js';
import { formatNumber } from '../utils/formatNumber.js';
import type { ThumbCollisionBehavior } from './types.js';

export function asc(a: number, b: number): number {
  return a - b;
}

export function getMidpoint(element: HTMLElement, vertical: boolean): number {
  const rect = element.getBoundingClientRect();
  return vertical ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2;
}

export function valueToPercent(value: number, min: number, max: number): number {
  if (max === min) {
    return 0;
  }
  return clamp(((value - min) * 100) / (max - min), 0, 100);
}

export function getDecimalPrecision(num: number): number {
  if (num === 0) {
    return 0;
  }
  if (Math.abs(num) < 1) {
    const parts = num.toExponential().split('e-');
    const mantissaDecimalPart = parts[0]?.split('.')[1];
    return (mantissaDecimalPart ? mantissaDecimalPart.length : 0) + parseInt(parts[1] ?? '0', 10);
  }
  const decimalPart = num.toString().split('.')[1];
  return decimalPart ? decimalPart.length : 0;
}

export function roundValueToStep(value: number, step: number, min: number): number {
  const nearest = Math.round((value - min) / step) * step + min;
  return Number(nearest.toFixed(Math.max(getDecimalPrecision(step), getDecimalPrecision(min))));
}

export function getNewValue(
  thumbValue: number,
  increment: number,
  direction: number,
  min: number,
  max: number,
): number {
  const value = thumbValue + increment * direction;
  const roundedValue = Number(
    value.toFixed(
      Math.max(
        getDecimalPrecision(thumbValue),
        getDecimalPrecision(increment),
        getDecimalPrecision(min),
      ),
    ),
  );
  return clamp(roundedValue, min, max);
}

export function getSliderValue(
  valueInput: number,
  index: number,
  min: number,
  max: number,
  range: boolean,
  values: readonly number[],
): number | number[] {
  const clamped = clamp(valueInput, min, max);
  if (!range) {
    return clamped;
  }
  const output = values.slice();
  output[index] = clamp(clamped, values[index - 1] ?? -Infinity, values[index + 1] ?? Infinity);
  return output.sort(asc);
}

export function validateMinimumDistance(
  values: number | readonly number[],
  step: number,
  minStepsBetweenValues: number,
): boolean {
  if (!Array.isArray(values)) {
    return true;
  }
  const minDistance = step * minStepsBetweenValues;
  for (let i = 0; i < values.length - 1; i += 1) {
    if (!(Math.abs(values[i]! - values[i + 1]!) >= minDistance)) {
      return false;
    }
  }
  return true;
}

export function getPushedThumbValues(
  values: readonly number[],
  index: number,
  nextValue: number,
  min: number,
  max: number,
  step: number,
  minStepsBetweenValues: number,
  initialValues?: readonly number[] | undefined,
): number[] {
  const nextValues = values.slice();
  const minValueDifference = step * minStepsBetweenValues;
  const lastIndex = nextValues.length - 1;
  const baseInitialValues = initialValues ?? values;

  const indexMin = min + index * minValueDifference;
  const indexMax = max - (lastIndex - index) * minValueDifference;
  nextValues[index] = clamp(nextValue, indexMin, indexMax);

  for (let i = index + 1; i <= lastIndex; i += 1) {
    const minAllowed = nextValues[i - 1]! + minValueDifference;
    const maxAllowed = max - (lastIndex - i) * minValueDifference;
    const initialValue = baseInitialValues[i]!;
    let candidate = Math.max(nextValues[i]!, minAllowed);
    if (initialValue < candidate) {
      candidate = Math.max(initialValue, minAllowed);
    }
    nextValues[i] = clamp(candidate, minAllowed, maxAllowed);
  }

  for (let i = index - 1; i >= 0; i -= 1) {
    const maxAllowed = nextValues[i + 1]! - minValueDifference;
    const minAllowed = min + i * minValueDifference;
    const initialValue = baseInitialValues[i]!;
    let candidate = Math.min(nextValues[i]!, maxAllowed);
    if (initialValue > candidate) {
      candidate = Math.min(initialValue, maxAllowed);
    }
    nextValues[i] = clamp(candidate, minAllowed, maxAllowed);
  }

  for (let i = 0; i <= lastIndex; i += 1) {
    nextValues[i] = Number(nextValues[i]!.toFixed(12));
  }

  return nextValues;
}

export interface ResolveThumbCollisionResult {
  value: number | number[];
  thumbIndex: number;
  didSwap: boolean;
}

export function resolveThumbCollision(
  behavior: ThumbCollisionBehavior,
  values: readonly number[],
  currentValues: readonly number[] | null | undefined,
  initialValues: readonly number[] | null | undefined,
  pressedIndex: number,
  nextValue: number,
  min: number,
  max: number,
  step: number,
  minStepsBetweenValues: number,
  isArrayValue = false,
): ResolveThumbCollisionResult {
  const activeValues = currentValues ?? values;
  const baselineValues = initialValues ?? values;
  const range = activeValues.length > 1;

  if (!range) {
    return {
      value: isArrayValue ? [nextValue] : nextValue,
      thumbIndex: 0,
      didSwap: false,
    };
  }

  const minValueDifference = step * minStepsBetweenValues;

  if (behavior === 'push') {
    return {
      value: getPushedThumbValues(
        activeValues,
        pressedIndex,
        nextValue,
        min,
        max,
        step,
        minStepsBetweenValues,
      ),
      thumbIndex: pressedIndex,
      didSwap: false,
    };
  }

  const candidateValues = activeValues.slice();
  const previousNeighbor = candidateValues[pressedIndex - 1];
  const nextNeighbor = candidateValues[pressedIndex + 1];
  const lowerBound = previousNeighbor != null ? previousNeighbor + minValueDifference : min;
  const upperBound = nextNeighbor != null ? nextNeighbor - minValueDifference : max;
  const pressedValueAfterClamp = Number(clamp(nextValue, lowerBound, upperBound).toFixed(12));
  candidateValues[pressedIndex] = pressedValueAfterClamp;

  if (behavior === 'swap') {
    const pressedInitialValue = activeValues[pressedIndex]!;
    const epsilon = 1e-7;
    const movingForward = nextValue > pressedInitialValue;
    const movingBackward = nextValue < pressedInitialValue;

    const shouldSwapForward =
      movingForward && nextNeighbor != null && nextValue >= nextNeighbor - epsilon;
    const shouldSwapBackward =
      movingBackward && previousNeighbor != null && nextValue <= previousNeighbor + epsilon;

    if (!shouldSwapForward && !shouldSwapBackward) {
      return { value: candidateValues, thumbIndex: pressedIndex, didSwap: false };
    }

    const targetIndex = shouldSwapForward ? pressedIndex + 1 : pressedIndex - 1;
    const initialValuesForPush = candidateValues.map((_, index) => {
      if (index === pressedIndex) {
        return pressedValueAfterClamp;
      }
      return baselineValues[index] ?? activeValues[index]!;
    });

    const nextValueForTarget = shouldSwapForward
      ? Math.max(nextValue, candidateValues[targetIndex]!)
      : Math.min(nextValue, candidateValues[targetIndex]!);

    const adjustedValues = getPushedThumbValues(
      candidateValues,
      targetIndex,
      nextValueForTarget,
      min,
      max,
      step,
      minStepsBetweenValues,
      initialValuesForPush,
    );

    const neighborIndex = shouldSwapForward ? targetIndex - 1 : targetIndex + 1;
    const previousValue = adjustedValues[neighborIndex - 1];
    const nextValueAfter = adjustedValues[neighborIndex + 1];

    const neighborLowerBound = Math.max(
      previousValue != null ? previousValue + minValueDifference : min,
      min + neighborIndex * minValueDifference,
    );
    const neighborUpperBound = Math.min(
      nextValueAfter != null ? nextValueAfter - minValueDifference : max,
      max - (adjustedValues.length - 1 - neighborIndex) * minValueDifference,
    );

    adjustedValues[neighborIndex] = Number(
      clamp(pressedValueAfterClamp, neighborLowerBound, neighborUpperBound).toFixed(12),
    );

    return { value: adjustedValues, thumbIndex: targetIndex, didSwap: true };
  }

  return { value: candidateValues, thumbIndex: pressedIndex, didSwap: false };
}

export function formatSliderNumber(
  value: number | undefined,
  locale?: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): string {
  if (value == null || Number.isNaN(value)) {
    return '';
  }
  try {
    return formatNumber(value, locale, format);
  } catch {
    return String(value);
  }
}

export function findClosestThumbIndex(values: readonly number[], currentValue: number): number {
  let closestIndex = 0;
  let minDistance = Infinity;
  for (let i = 0; i < values.length; i += 1) {
    const distance = Math.abs(values[i]! - currentValue);
    if (distance <= minDistance) {
      minDistance = distance;
      closestIndex = i;
    }
  }
  return closestIndex;
}
