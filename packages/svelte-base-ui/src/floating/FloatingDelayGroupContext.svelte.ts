import { getContext, setContext, untrack } from 'svelte';
import { Timeout } from '../utils/timeout.svelte.js';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import { REASONS } from '../internals/reasons.js';
import type { Delay, FloatingRootContextInput } from './types.js';
import { getDelay } from './interactions/hoverShared.js';

export interface DelayGroupContextValue {
  readonly hasProvider: boolean;
  readonly timeoutMs: number;
  readonly delayRef: { current: Delay };
  readonly initialDelayRef: { current: Delay };
  readonly timeout: Timeout;
  readonly currentIdRef: { current: string | symbol | null | undefined };
  readonly currentContextRef: {
    current: {
      onOpenChange: (open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void;
      setIsInstantPhase: (value: boolean) => void;
    } | null;
  };
}

const DELAY_GROUP_KEY = Symbol('FloatingDelayGroupContext');

const defaultContext: DelayGroupContextValue = {
  hasProvider: false,
  timeoutMs: 0,
  delayRef: { current: 0 },
  initialDelayRef: { current: 0 },
  timeout: new Timeout(),
  currentIdRef: { current: null },
  currentContextRef: { current: null },
};

export function setDelayGroupContext(value: DelayGroupContextValue): void {
  setContext(DELAY_GROUP_KEY, value);
}

export function getDelayGroupContext(): DelayGroupContextValue {
  return getContext<DelayGroupContextValue | undefined>(DELAY_GROUP_KEY) ?? defaultContext;
}

export interface CreateDelayGroupOptions {
  open: () => boolean;
}

export interface CreateDelayGroupReturn {
  readonly activeIdRef: { current: string | symbol | null | undefined };
  readonly delayRef: { current: Delay };
  readonly isInstantPhase: boolean;
  readonly hasProvider: boolean;
}

export function createDelayGroup(
  storeInput: FloatingRootContextInput,
  options: CreateDelayGroupOptions,
): CreateDelayGroupReturn {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const groupContext = getDelayGroupContext();
  const {
    currentIdRef,
    delayRef,
    initialDelayRef,
    currentContextRef,
    hasProvider,
    timeout,
  } = groupContext;

  const fallbackId = Symbol('delay-group-item');
  let isInstantPhase = $state(false);
  const setIsInstantPhase = (val: boolean) => {
    isInstantPhase = val;
  };

  $effect.pre(() => {
    const store = getStore();
    const open = options.open();
    const floatingId = store.floatingId ?? fallbackId;
    const timeoutMs = groupContext.timeoutMs;

    function unset(): void {
      currentContextRef.current?.setIsInstantPhase(false);
      currentIdRef.current = null;
      currentContextRef.current = null;
      delayRef.current = initialDelayRef.current;
      timeout.clear();
    }

    if (!currentIdRef.current) {
      return undefined;
    }

    if (!open && currentIdRef.current === floatingId) {
      isInstantPhase = false;

      if (timeoutMs) {
        const closingId = floatingId;
        timeout.start(timeoutMs, () => {
          if (
            getStore().open ||
            (currentIdRef.current && currentIdRef.current !== closingId)
          ) {
            return;
          }
          unset();
        });
        return () => {
          if (untrack(() => options.open()) || currentIdRef.current !== closingId) {
            timeout.clear();
          }
        };
      }

      unset();
    }

    return undefined;
  });

  $effect.pre(() => {
    const store = getStore();
    const open = options.open();
    const floatingId = store.floatingId ?? fallbackId;
    if (!open) {
      return;
    }

    const prevContext = currentContextRef.current;
    const prevId = currentIdRef.current;

    timeout.clear();
    currentContextRef.current = { onOpenChange: store.setOpen, setIsInstantPhase };
    currentIdRef.current = floatingId;
    delayRef.current = {
      open: 0,
      close: getDelay(initialDelayRef.current, 'close'),
    };

    if (prevId !== null && prevId !== floatingId) {
      isInstantPhase = true;
      prevContext?.setIsInstantPhase(true);
      prevContext?.onOpenChange(false, createChangeEventDetails(REASONS.none));
    } else {
      isInstantPhase = false;
      prevContext?.setIsInstantPhase(false);
    }
  });

  $effect.pre(() => {
    const floatingId = getStore().floatingId ?? fallbackId;
    return () => {
      if (currentIdRef.current === floatingId) {
        currentContextRef.current = null;

        if (!untrack(() => options.open())) {
          return;
        }

        currentIdRef.current = null;
        delayRef.current = initialDelayRef.current;
        timeout.clear();
      }
    };
  });

  return {
    get activeIdRef() {
      return currentIdRef;
    },
    get hasProvider() {
      return hasProvider;
    },
    get delayRef() {
      return delayRef;
    },
    get isInstantPhase() {
      return isInstantPhase;
    },
  };
}
