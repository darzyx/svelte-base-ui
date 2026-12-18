import { clamp } from '../utils/clamp.js';
import { getDecimalPrecision } from '../utils/decimal.js';
import { formatNumber } from '../utils/formatNumber.js';
import type { ThumbCollisionBehavior } from './types.js';

export { getDecimalPrecision };

export function asc(a: number, b: number): number {
  return a - b;
}

export function getMidpoint(element: HTMLElement, vertical: boolean): number {
  const rect = element.getBoundingClientRect();
  return vertical ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2;
}

export function valueToPercent(value: number, min: number, max: number): number {
  return ((value - min) * 100) / (max - min);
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
    const initialValue = baseInitialValues[i];
    const candidate =
      initialValue !== undefined && initialValue < values[i]! ? initialValue : values[i]!;
    nextValues[i] = clamp(candidate, minAllowed, maxAllowed);
  }

  for (let i = index - 1; i >= 0; i -= 1) {
    const maxAllowed = nextValues[i + 1]! - minValueDifference;
    const minAllowed = min + i * minValueDifference;
    const initialValue = baseInitialValues[i];
    const candidate =
      initialValue !== undefined && initialValue > values[i]! ? initialValue : values[i]!;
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

  if (activeValues.length < 2) {
    return {
      value: isArrayValue ? [nextValue] : nextValue,
      thumbIndex: 0,
      didSwap: false,
    };
  }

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

  const minValueDifference = step * minStepsBetweenValues;
  const candidateValues = activeValues.slice();
  const previousNeighbor = candidateValues[pressedIndex - 1];
  const nextNeighbor = candidateValues[pressedIndex + 1];
  const lowerBound = previousNeighbor != null ? previousNeighbor + minValueDifference : min;
  const upperBound = nextNeighbor != null ? nextNeighbor - minValueDifference : max;
  const pressedValueAfterClamp = Number(clamp(nextValue, lowerBound, upperBound).toFixed(12));
  candidateValues[pressedIndex] = pressedValueAfterClamp;

  let targetIndex = pressedIndex;
  if (behavior === 'swap') {
    const pressedValue = activeValues[pressedIndex]!;
    const epsilon = 1e-7;
    if (nextValue > pressedValue && nextNeighbor != null && nextValue >= nextNeighbor - epsilon) {
      targetIndex += 1;
    } else if (
      nextValue < pressedValue &&
      previousNeighbor != null &&
      nextValue <= previousNeighbor + epsilon
    ) {
      targetIndex -= 1;
    }
  }

  if (targetIndex === pressedIndex) {
    return { value: candidateValues, thumbIndex: pressedIndex, didSwap: false };
  }

  const initialValuesForPush = (initialValues ?? values).slice(0, candidateValues.length);
  initialValuesForPush[pressedIndex] = pressedValueAfterClamp;
  const nextValueForTarget =
    targetIndex > pressedIndex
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

  // The previously pressed thumb stays in its original slot when focus moves to its neighbor.
  const previousValue = adjustedValues[pressedIndex - 1];
  const nextValueAfter = adjustedValues[pressedIndex + 1];
  const neighborLowerBound = Math.max(
    previousValue != null ? previousValue + minValueDifference : min,
    min + pressedIndex * minValueDifference,
  );
  const neighborUpperBound = Math.min(
    nextValueAfter != null ? nextValueAfter - minValueDifference : max,
    max - (adjustedValues.length - 1 - pressedIndex) * minValueDifference,
  );
  adjustedValues[pressedIndex] = Number(
    clamp(pressedValueAfterClamp, neighborLowerBound, neighborUpperBound).toFixed(12),
  );

  return { value: adjustedValues, thumbIndex: targetIndex, didSwap: true };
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
