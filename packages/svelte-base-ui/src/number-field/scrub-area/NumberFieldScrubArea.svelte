<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { platform } from '../../utils/platform/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import type { NumberFieldScrubAreaProps } from '../types.js';

  let {
    direction = 'horizontal',
    pixelSensitivity = 2,
    teleportDistance,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldScrubAreaProps = $props();

  const nf = useNumberFieldContext();
  let scrubEl = $state.raw<HTMLElement | null>(null);
  let accumulatedDelta = 0;
  let lastClientX = 0;
  let lastClientY = 0;
  let cursorX = 0;
  let cursorY = 0;
  let cleanupWindowListeners: (() => void) | null = null;

  $effect.pre(() => {
    nf.setScrubDirection(direction);
  });

  function stopScrub(event?: Event): void {
    cleanupWindowListeners?.();
    cleanupWindowListeners = null;

    const doc = ownerDocument(scrubEl);
    if (doc.pointerLockElement && typeof doc.exitPointerLock === 'function') {
      try {
        doc.exitPointerLock();
      } catch {
        // Ignore
      }
    }

    if (nf.isScrubbing) {
      nf.setScrubbing(false);
      nf.setScrubCursorPosition(null);
      nf.commitCurrentValue(REASONS.scrub, event);
    }
  }

  $effect(() => () => stopScrub());

  function onpointerdown(event: PointerEvent): void {
    if (nf.disabled || nf.readOnly || event.button !== 0 || event.pointerType === 'touch') {
      return;
    }

    event.preventDefault();
    accumulatedDelta = 0;
    lastClientX = event.clientX;
    lastClientY = event.clientY;
    cursorX = event.clientX;
    cursorY = event.clientY;
    nf.setScrubbing(true);
    nf.setScrubCursorPosition({ x: cursorX, y: cursorY });

    const el = scrubEl;
    // WebKit causes significant layout shift with the native pointer-lock banner, so skip it.
    if (el && !platform.engine.webkit && typeof el.requestPointerLock === 'function') {
      try {
        Promise.resolve(el.requestPointerLock()).catch(() => {
          // Pointer lock denied or unsupported; fall back to client deltas
        });
      } catch {
        // Pointer lock may throw synchronously in restricted environments
      }
    }

    const win = ownerWindow(el);

    function handleMove(moveEvent: PointerEvent): void {
      const dx = moveEvent.movementX || moveEvent.clientX - lastClientX;
      const dy = moveEvent.movementY || moveEvent.clientY - lastClientY;
      lastClientX = moveEvent.clientX;
      lastClientY = moveEvent.clientY;

      cursorX += dx;
      cursorY += dy;
      if (teleportDistance) {
        const half = teleportDistance / 2;
        if (Math.abs(cursorX - event.clientX) > half) cursorX = event.clientX;
        if (Math.abs(cursorY - event.clientY) > half) cursorY = event.clientY;
      }
      nf.setScrubCursorPosition({ x: cursorX, y: cursorY });

      const delta = direction === 'horizontal' ? dx : -dy;
      accumulatedDelta += delta;

      const sensitivity = Math.max(1, pixelSensitivity);
      const steps = Math.trunc(accumulatedDelta / sensitivity);
      if (steps !== 0) {
        accumulatedDelta -= steps * sensitivity;
        const stepSize = moveEvent.shiftKey
          ? nf.largeStep
          : moveEvent.altKey
            ? nf.smallStep
            : nf.step;
        nf.incrementValue(Math.abs(steps) * stepSize, {
          direction: steps > 0 ? 1 : -1,
          reason: REASONS.scrub,
          event: moveEvent,
          commit: false,
        });
      }
    }

    function handleUp(upEvent: PointerEvent): void {
      stopScrub(upEvent);
    }

    cleanupWindowListeners = mergeCleanups(
      addEventListener(win, 'pointermove', handleMove),
      addEventListener(win, 'pointerup', handleUp),
      addEventListener(win, 'pointercancel', handleUp),
    );
  }

  const scrubAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      scrubEl = node;
    });
    return () => {
      untrack(() => {
        if (scrubEl === node) {
          scrubEl = null;
        }
      });
    };
  };

  const renderProps = $derived([
    {
      role: 'presentation',
      onpointerdown,
      style: {
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        cursor: nf.disabled || nf.readOnly ? undefined : direction === 'horizontal' ? 'ew-resize' : 'ns-resize',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={nf.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={scrubAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
