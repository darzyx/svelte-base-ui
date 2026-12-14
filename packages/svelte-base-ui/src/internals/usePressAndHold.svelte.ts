import { Timeout } from '../utils/timeout.svelte.js';
import { Interval } from '../utils/interval.svelte.js';

export interface PressAndHoldOptions {
  /** Initial delay before repeating starts (ms). @default 400 */
  initialDelay?: number | undefined;
  /** Interval between repeated ticks (ms). @default 60 */
  repeatInterval?: number | undefined;
  /** Callback fired immediately on start and on each repeat tick. */
  onTick: () => void;
}

export interface PressAndHoldController {
  start(): void;
  stop(): void;
  readonly active: boolean;
}

/**
 * Reusable press-and-hold auto-repeat timer (used by steppers, scroll arrows, etc.).
 */
export function createPressAndHold(options: PressAndHoldOptions): PressAndHoldController {
  const initialDelay = options.initialDelay ?? 400;
  const repeatInterval = options.repeatInterval ?? 60;
  const delayTimer = new Timeout();
  const intervalTimer = new Interval();
  let active = $state(false);

  function stop(): void {
    active = false;
    delayTimer.clear();
    intervalTimer.clear();
  }

  function start(): void {
    stop();
    active = true;
    options.onTick();
    delayTimer.start(initialDelay, () => {
      intervalTimer.start(repeatInterval, () => {
        options.onTick();
      });
    });
  }

  $effect(() => () => {
    stop();
  });

  return {
    start,
    stop,
    get active() {
      return active;
    },
  };
}

export const usePressAndHold = createPressAndHold;
