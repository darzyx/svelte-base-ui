import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import NumberFieldDeepHost from '../number-field/__fixtures__/NumberFieldDeepHost.svelte';
import SliderDeepHost from '../slider/__fixtures__/SliderDeepHost.svelte';
import OTPFieldDeepHost from '../otp-field/__fixtures__/OTPFieldDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Forms & Range Controls — Real Browser Parity', () => {
  it('Slider updates value on real pointer clicks and drags across the track', async () => {
    const screen = await render(SliderDeepHost, { defaultValue: 0, min: 0, max: 100, step: 1 });
    const track = screen.getByTestId('slider-track').element() as HTMLElement;
    const valueEl = screen.getByTestId('slider-value').element() as HTMLElement;
    const rect = track.getBoundingClientRect();

    expect(rect.width).toBe(200);

    // Pointer down at 50% of track width
    const midX = rect.left + rect.width * 0.5;
    const midY = rect.top + rect.height * 0.5;
    track.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId: 1,
        clientX: midX,
        clientY: midY,
      }),
    );
    await expect.poll(() => Number(valueEl.textContent)).toBeGreaterThanOrEqual(48);
    await expect.poll(() => Number(valueEl.textContent)).toBeLessThanOrEqual(52);

    // Drag to 75% of track width
    track.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX: rect.left + rect.width * 0.75,
        clientY: midY,
      }),
    );
    track.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX: rect.left + rect.width * 0.75,
        clientY: midY,
      }),
    );
    await expect.poll(() => Number(valueEl.textContent)).toBeGreaterThanOrEqual(73);
    await expect.poll(() => Number(valueEl.textContent)).toBeLessThanOrEqual(77);
  });

  it('Slider multi-thumb picks the closer thumb on track click in real layout', async () => {
    const screen = await render(SliderDeepHost, {
      defaultValue: [20, 80],
      min: 0,
      max: 100,
      step: 1,
    });
    const track = screen.getByTestId('slider-track').element() as HTMLElement;
    const input0 = screen
      .getByTestId('thumb-0')
      .element()
      .querySelector('input[type="range"]') as HTMLInputElement;
    const input1 = screen
      .getByTestId('thumb-1')
      .element()
      .querySelector('input[type="range"]') as HTMLInputElement;
    const rect = track.getBoundingClientRect();

    // Click near 90% -> moves thumb 1, leaves thumb 0 at 20
    track.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId: 2,
        clientX: rect.left + rect.width * 0.9,
        clientY: rect.top + rect.height * 0.5,
      }),
    );
    document.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 2,
      }),
    );

    await expect.poll(() => Number(input1.value)).toBeGreaterThanOrEqual(88);
    expect(Number(input0.value)).toBe(20);
  });

  it('NumberField scrubs value on pointer drag over ScrubArea in real browser', async () => {
    const screen = await render(NumberFieldDeepHost, { defaultValue: 10, step: 1 });
    const scrub = screen.getByTestId('nf-scrub').element() as HTMLElement;
    const input = screen.getByTestId('nf-input').element() as HTMLInputElement;
    const rect = scrub.getBoundingClientRect();

    scrub.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        pointerType: 'mouse',
        pointerId: 3,
        clientX: rect.left + 10,
        clientY: rect.top + 5,
      }),
    );

    for (let dx = 1; dx <= 5; dx += 1) {
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          buttons: 1,
          pointerType: 'mouse',
          pointerId: 3,
          clientX: rect.left + 10 + dx * 12,
          clientY: rect.top + 5,
          movementX: 12,
          movementY: 0,
        }),
      );
    }

    window.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 0,
        pointerType: 'mouse',
        pointerId: 3,
      }),
    );

    await expect.poll(() => Number(input.value)).toBeGreaterThan(10);
  });

  it('OTPField advances focus across slots when typing real keyboard characters', async () => {
    const screen = await render(OTPFieldDeepHost, { length: 4 });
    const s0 = screen.getByTestId('slot-0');
    const s3 = screen.getByTestId('slot-3').element() as HTMLInputElement;

    await userEvent.click(s0);
    await userEvent.keyboard('9412');

    await expect.poll(() => s3.value).toBe('2');
    expect((screen.getByTestId('slot-0').element() as HTMLInputElement).value).toBe('9');
    expect((screen.getByTestId('slot-1').element() as HTMLInputElement).value).toBe('4');
    expect((screen.getByTestId('slot-2').element() as HTMLInputElement).value).toBe('1');
  });
});
