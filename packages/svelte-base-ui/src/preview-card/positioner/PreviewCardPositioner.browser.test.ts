import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import PreviewCardPositionerHost from './__fixtures__/PreviewCardPositionerHost.svelte';

type RectLike = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

function hoverAt(element: Element, clientX: number, clientY: number) {
  element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false, clientX, clientY }));
  element.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX, clientY }));
}

function mockClientRects(element: Element, rects: RectLike[]) {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  const right = Math.max(...rects.map((rect) => rect.right));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));
  const boundingRect = DOMRect.fromRect({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });

  Object.defineProperty(element, 'getClientRects', {
    configurable: true,
    value: () =>
      rects.map((rect) =>
        DOMRect.fromRect({
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        }),
      ),
  });

  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => boundingRect,
  });
}

describe('<PreviewCard.Positioner /> multiline inline trigger (browser)', () => {
  afterEach(() => {
    window.scrollTo(0, 0);
    document.documentElement.style.height = '';
    document.body.style.height = '';
    document.body.style.margin = '';
  });

  it('positions the popup relative to the hovered line of a multiline trigger', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-basic' });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const secondLineRect = triggerRects[1]!;
    hoverAt(
      trigger,
      secondLineRect.left + secondLineRect.width / 2,
      secondLineRect.top + secondLineRect.height / 2,
    );

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();

    const expectedY = secondLineRect.bottom + 5;
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - expectedY))
      .toBeLessThanOrEqual(2);

    const { x: positionerX } = positioner.element().getBoundingClientRect();
    expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
    expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
  });

  it('uses the latest hovered line with delayed opening', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-delayed' });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const firstLineRect = triggerRects[0]!;
    const secondLineRect = triggerRects[1]!;

    trigger.dispatchEvent(
      new MouseEvent('mouseenter', {
        bubbles: false,
        clientX: firstLineRect.left + firstLineRect.width / 2,
        clientY: firstLineRect.top + firstLineRect.height / 2,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: firstLineRect.left + firstLineRect.width / 2,
        clientY: firstLineRect.top + firstLineRect.height / 2,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: secondLineRect.left + secondLineRect.width / 2,
        clientY: secondLineRect.top + secondLineRect.height / 2,
      }),
    );

    expect(document.querySelector('[data-testid="positioner"]')).toBeNull();

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();

    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (secondLineRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);
  });

  it('keeps the popup aligned after page scroll', async () => {
    document.documentElement.style.height = '4000px';
    document.body.style.height = '4000px';
    document.body.style.margin = '0';

    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-scroll' });

    window.scrollTo(0, 1000);
    await expect.poll(() => Math.round(window.scrollY)).toBe(1000);

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(1);

    const secondLineRect = triggerRects[1]!;
    hoverAt(
      trigger,
      secondLineRect.left + secondLineRect.width / 2,
      secondLineRect.top + secondLineRect.height / 2,
    );

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();

    const expectedY = secondLineRect.bottom + 5;
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - expectedY))
      .toBeLessThanOrEqual(2);

    const { x: positionerX } = positioner.element().getBoundingClientRect();
    expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
    expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
  });

  it('stays anchored to the opened line while already open', async () => {
    let positionUpdateCount = 0;
    const screen = await render(PreviewCardPositionerHost, {
      mode: 'multiline-stay-anchored',
      onPositionUpdate: () => {
        positionUpdateCount += 1;
      },
    });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const firstLineRect = triggerRects[0]!;
    const secondLineRect = triggerRects[1]!;

    hoverAt(
      trigger,
      firstLineRect.left + firstLineRect.width / 2,
      firstLineRect.top + firstLineRect.height / 2,
    );

    const positioner = screen.getByTestId('positioner');
    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (firstLineRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);
    const positionUpdateCountBeforeReentry = positionUpdateCount;

    trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    hoverAt(
      trigger,
      secondLineRect.left + secondLineRect.width / 2,
      secondLineRect.top + secondLineRect.height / 2,
    );

    window.dispatchEvent(new Event('resize'));
    await expect.poll(() => positionUpdateCount).toBeGreaterThan(positionUpdateCountBeforeReentry);

    expect(
      Math.abs(positioner.element().getBoundingClientRect().y - (firstLineRect.bottom + 5)),
    ).toBeLessThanOrEqual(2);
  });

  it('re-anchors to a newly entered line while reopening during close transition', async () => {
    const screen = await render(PreviewCardPositionerHost, {
      mode: 'multiline-reentry-close-transition',
    });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const firstLineRect = triggerRects[0]!;
    const secondLineRect = triggerRects[1]!;

    hoverAt(
      trigger,
      firstLineRect.left + firstLineRect.width / 2,
      firstLineRect.top + firstLineRect.height / 2,
    );

    const positioner = screen.getByTestId('positioner');
    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (firstLineRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);

    trigger.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    await expect.element(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');

    trigger.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        clientX: secondLineRect.left + secondLineRect.width / 2,
        clientY: secondLineRect.top + secondLineRect.height / 2,
      }),
    );
    trigger.dispatchEvent(
      new MouseEvent('mouseenter', {
        bubbles: false,
        clientX: secondLineRect.left + secondLineRect.width / 2,
        clientY: secondLineRect.top + secondLineRect.height / 2,
      }),
    );

    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (secondLineRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);
  });

  it('positions the popup relative to the side-aligned rect when open is controlled', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-controlled-open' });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(1);

    const targetRect = triggerRects[triggerRects.length - 1]!;
    const expectedY = targetRect.bottom + 5;
    const positioner = screen.getByTestId('positioner');

    await expect.element(positioner).toBeVisible();
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - expectedY))
      .toBeLessThanOrEqual(2);

    const { x: positionerX } = positioner.element().getBoundingClientRect();
    expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
    expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
  });

  it('clears hovered-line coords after close before controlled reopen of the same trigger', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-controlled-reopen' });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const secondLineRect = triggerRects[1]!;
    hoverAt(
      trigger,
      secondLineRect.left + secondLineRect.width / 2,
      secondLineRect.top + secondLineRect.height / 2,
    );

    const positioner = screen.getByTestId('positioner');
    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (secondLineRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);

    await screen.getByRole('button', { name: 'Close' }).click();
    await expect.element(positioner).toHaveAttribute('hidden');

    await screen.getByRole('button', { name: 'Open' }).click();

    const targetRect = triggerRects[triggerRects.length - 1]!;
    await expect.element(positioner).toBeVisible();
    await expect
      .poll(() =>
        Math.abs(positioner.element().getBoundingClientRect().y - (targetRect.bottom + 5)),
      )
      .toBeLessThanOrEqual(2);
  });

  it('ignores stale hovered coords when a controlled trigger switch reuses the popup', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-controlled-switch' });

    const trigger1 = screen.getByTestId('trigger-1').element();
    const trigger2 = screen.getByTestId('trigger-2').element();

    mockClientRects(trigger1, [
      { left: 180, top: 0, right: 220, bottom: 10, width: 40, height: 10 },
      { left: 100, top: 20, right: 160, bottom: 30, width: 60, height: 10 },
    ]);
    mockClientRects(trigger2, [
      { left: 180, top: 100, right: 220, bottom: 110, width: 40, height: 10 },
      { left: 100, top: 120, right: 160, bottom: 130, width: 60, height: 10 },
    ]);

    hoverAt(trigger1, 200, 5);
    await expect.element(screen.getByTestId('positioner')).toBeVisible();

    await screen.getByRole('button', { name: 'Switch' }).click();

    const positioner = screen.getByTestId('positioner');
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - 135))
      .toBeLessThanOrEqual(2);

    const { x: positionerX } = positioner.element().getBoundingClientRect();
    expect(positionerX).toBeGreaterThanOrEqual(90);
    expect(positionerX).toBeLessThanOrEqual(170);
  });

  it('uses the hovered line with a custom anchor in a clipped keepMounted portal', async () => {
    document.body.style.margin = '0';

    const screen = await render(PreviewCardPositionerHost, {
      mode: 'multiline-custom-anchor-clipped',
    });

    const portalContainer = screen.getByTestId('portal-container').element();
    const trigger = screen.getByTestId('trigger').element();
    const positioner = screen.getByTestId('positioner');

    mockClientRects(trigger, [
      { left: 180, top: 80, right: 220, bottom: 90, width: 40, height: 10 },
      { left: 0, top: 100, right: 60, bottom: 110, width: 60, height: 10 },
    ]);

    hoverAt(trigger, 30, 105);

    await expect.element(positioner).toBeVisible();
    expect(portalContainer.contains(positioner.element())).toBe(true);
    await expect.element(positioner).toHaveAttribute('data-side', 'top');
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - 55))
      .toBeLessThanOrEqual(2);
  });

  it('positions the popup relative to the side-aligned rect when opened via focus', async () => {
    const screen = await render(PreviewCardPositionerHost, { mode: 'multiline-focus' });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(1);

    const targetRect = triggerRects[0]!;
    const expectedY = targetRect.top - 40 - 5;

    await userEvent.tab();

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();
    await expect
      .poll(() => Math.abs(positioner.element().getBoundingClientRect().y - expectedY))
      .toBeLessThanOrEqual(2);

    const { x: positionerX } = positioner.element().getBoundingClientRect();
    expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
    expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
  });

  it('clears hovered-line coords when opened via focus', async () => {
    const screen = await render(PreviewCardPositionerHost, {
      mode: 'multiline-focus-clears-hover',
    });

    const trigger = screen.getByTestId('trigger').element();
    const triggerRects = trigger.getClientRects();
    expect(triggerRects.length).toBeGreaterThan(2);

    const secondLineRect = triggerRects[1]!;
    hoverAt(
      trigger,
      secondLineRect.left + secondLineRect.width / 2,
      secondLineRect.top + secondLineRect.height / 2,
    );

    const targetRect = triggerRects[0]!;
    const expectedY = targetRect.top - 40 - 5;

    await userEvent.tab();

    const positioner = screen.getByTestId('positioner');
    await expect.element(positioner).toBeVisible();
    await expect
      .poll(() => {
        const posY = positioner.element().getBoundingClientRect().y;
        const diff = Math.abs(posY - expectedY);
        return diff <= 2
          ? 'ok'
          : `diff=${diff} posY=${posY} expectedY=${expectedY} scrollY=${window.scrollY} side=${positioner.element().getAttribute('data-side')} rects=${Array.from(
              trigger.getClientRects(),
            )
              .map((r) => r.top)
              .join(',')}`;
      })
      .toBe('ok');
  });
});
