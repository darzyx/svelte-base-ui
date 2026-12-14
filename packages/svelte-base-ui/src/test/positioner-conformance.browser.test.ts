import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import type { OffsetFunction } from '../internals/createAnchorPositioning.svelte.js';
import PositionerConformanceHost from './__fixtures__/PositionerConformanceHost.svelte';

type PositionerConformanceKind =
  | 'popover'
  | 'tooltip'
  | 'preview-card'
  | 'menu'
  | 'select'
  | 'combobox';

const anchorWidth = 72;
const anchorHeight = 36;
const popupWidth = 52;
const baselineX = (anchorWidth - popupWidth) / 2;
const baselineY = anchorHeight;

const offsetCases = [
  {
    prop: 'sideOffset' as const,
    numberPosition: (offset: number) => ({ x: baselineX, y: baselineY + offset }),
    offsetFunction: ((data) => data.positioner.width + data.anchor.width) as OffsetFunction,
    functionPosition: { x: baselineX, y: baselineY + popupWidth + anchorWidth },
  },
  {
    prop: 'alignOffset' as const,
    numberPosition: (offset: number) => ({ x: baselineX + offset, y: baselineY }),
    offsetFunction: ((data) => data.positioner.width) as OffsetFunction,
    functionPosition: { x: baselineX + popupWidth, y: baselineY },
  },
];

const callbackDataCases = [
  {
    description: 'the latest side after a flip',
    positioner: { side: 'left' as const },
    key: 'side' as const,
    direction: 'ltr' as const,
    expected: 'right',
  },
  {
    description: 'the logical side after a flip',
    positioner: { side: 'inline-start' as const },
    key: 'side' as const,
    direction: 'ltr' as const,
    expected: 'inline-end',
  },
  {
    description: 'the logical side in RTL mode',
    positioner: { side: 'inline-start' as const },
    key: 'side' as const,
    direction: 'rtl' as const,
    expected: 'inline-start',
  },
];

function describePositionerConformance(config: {
  kind: PositionerConformanceKind;
  hasViewport?: boolean;
}) {
  const { kind, hasViewport = false } = config;

  describe(`Positioner conformance (${kind})`, () => {
    for (const { prop, numberPosition, offsetFunction, functionPosition } of offsetCases) {
      describe(`prop: ${prop}`, () => {
        it('offsets the positioner when a number is specified', async () => {
          const offset = 7;
          const screen = await render(PositionerConformanceHost, {
            kind,
            positionerProps: { side: 'bottom', align: 'center', [prop]: offset },
          });

          const pos = screen.getByTestId('positioner');
          const { x, y } = numberPosition(offset);
          await expect
            .poll(() => {
              const r = pos.element().getBoundingClientRect();
              return { x: Math.round(r.x), y: Math.round(r.y) };
            })
            .toEqual({ x, y });
        });

        it('offsets the positioner when a function is specified', async () => {
          const screen = await render(PositionerConformanceHost, {
            kind,
            positionerProps: { side: 'bottom', align: 'center', [prop]: offsetFunction },
          });

          const pos = screen.getByTestId('positioner');
          const { x, y } = functionPosition;
          await expect
            .poll(() => {
              const r = pos.element().getBoundingClientRect();
              return { x: Math.round(r.x), y: Math.round(r.y) };
            })
            .toEqual({ x, y });
        });

        for (const c of callbackDataCases) {
          it(`reads ${c.description} inside the function`, async () => {
            let captured = 'none';
            const screen = await render(PositionerConformanceHost, {
              kind,
              direction: c.direction,
              positionerProps: {
                ...c.positioner,
                [prop]: ((data) => {
                  captured = data[c.key];
                  return 0;
                }) satisfies OffsetFunction,
              },
            });

            const pos = screen.getByTestId('positioner');
            await expect.element(pos).toHaveAttribute(`data-${c.key}`, c.expected);
            await expect.poll(() => captured).toBe(c.expected);
          });
        }
      });
    }

    it('rests exactly at collisionPadding from the colliding edge', async () => {
      const collisionPadding = 12;
      const screen = await render(PositionerConformanceHost, {
        kind,
        open: false,
        wrapperStyle: 'position: fixed; bottom: 8px; left: 16px;',
        popupStyle: 'width: 200px; height: 1000px; max-height: var(--available-height);',
        positionerProps: {
          side: 'bottom',
          sideOffset: 8,
          collisionPadding,
          collisionAvoidance: { fallbackAxisSide: 'none' },
        },
      });

      await screen.rerender({
        kind,
        open: true,
        wrapperStyle: 'position: fixed; bottom: 8px; left: 16px;',
        popupStyle: 'width: 200px; height: 1000px; max-height: var(--available-height);',
        positionerProps: {
          side: 'bottom',
          sideOffset: 8,
          collisionPadding,
          collisionAvoidance: { fallbackAxisSide: 'none' },
        },
      });

      const pos = screen.getByTestId('positioner');
      await expect.element(pos).toHaveAttribute('data-side', 'top');
      await expect
        .poll(() => Math.round(pos.element().getBoundingClientRect().top))
        .toBe(collisionPadding);
    });

    it('uses transform positioning without Viewport', async () => {
      const screen = await render(PositionerConformanceHost, {
        kind,
        positionerProps: { side: 'bottom', align: 'center' },
      });
      const pos = screen.getByTestId('positioner');
      await expect
        .poll(() => pos.element().style.transform)
        .toBe(`translate(${baselineX}px, ${baselineY}px)`);
    });

    if (hasViewport) {
      it('uses top/left positioning with Viewport and switches back to transform when Viewport unmounts', async () => {
        const screen = await render(PositionerConformanceHost, {
          kind,
          withViewport: true,
          positionerProps: { side: 'bottom', align: 'center' },
        });
        const pos = screen.getByTestId('positioner');
        await expect.poll(() => pos.element().style.transform).toBe('');
        await expect.poll(() => pos.element().style.left).toBe(`${baselineX}px`);
        await expect.poll(() => pos.element().style.top).toBe(`${baselineY}px`);

        await screen.rerender({
          kind,
          withViewport: false,
          positionerProps: { side: 'bottom', align: 'center' },
        });
        await expect
          .poll(() => pos.element().style.transform)
          .toBe(`translate(${baselineX}px, ${baselineY}px)`);
      });
    }
  });
}

describePositionerConformance({ kind: 'popover', hasViewport: true });
describePositionerConformance({ kind: 'tooltip', hasViewport: true });
describePositionerConformance({ kind: 'preview-card', hasViewport: true });
describePositionerConformance({ kind: 'menu', hasViewport: true });
describePositionerConformance({ kind: 'select' });
describePositionerConformance({ kind: 'combobox' });
