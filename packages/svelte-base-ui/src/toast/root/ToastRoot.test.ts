import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import * as ToastRootModule from './ToastRoot.svelte';
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { ToastRootState } from '../types.js';
import { describeConformance } from '../../test/describeConformance.js';
import ToastPartWrapper from '../__fixtures__/ToastPartWrapper.svelte';
import ToastRootHost from '../__fixtures__/ToastRootHost.svelte';

const ToastRoot = ToastRootModule.default;
const { toastRootStateAttributesMapping } = ToastRootModule as unknown as {
  toastRootStateAttributesMapping: StateAttributesMapping<ToastRootState>;
};

const toast = {
  id: 'test',
  title: 'Toast title',
};

function simulateSwipe(
  element: HTMLElement,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  releaseTarget: HTMLElement | Document = element,
  releaseType: 'pointerup' | 'pointercancel' = 'pointerup',
) {
  fireEvent.pointerDown(element, {
    clientX: startX,
    clientY: startY,
    button: 0,
    bubbles: true,
    pointerId: 1,
  });

  let deltaX = 0;
  if (endX > startX) {
    deltaX = 1;
  } else if (endX < startX) {
    deltaX = -1;
  }

  let deltaY = 0;
  if (endY > startY) {
    deltaY = 1;
  } else if (endY < startY) {
    deltaY = -1;
  }

  fireEvent.pointerMove(element, {
    clientX: startX + deltaX,
    clientY: startY + deltaY,
    bubbles: true,
    pointerId: 1,
  });

  fireEvent.pointerMove(element, {
    clientX: endX,
    clientY: endY,
    bubbles: true,
    pointerId: 1,
  });

  const releaseEvent = {
    clientX: endX,
    clientY: endY,
    bubbles: true,
    pointerId: 1,
  };

  if (releaseType === 'pointercancel') {
    fireEvent.pointerCancel(releaseTarget, releaseEvent);
  } else {
    fireEvent.pointerUp(releaseTarget, releaseEvent);
  }
}

describe('<Toast.Root />', () => {
  describeConformance(ToastRoot, () => ({
    refInstanceof: HTMLDivElement,
    componentProps: { toast },
    wrapper: ToastPartWrapper,
    wrapperProps: { mode: 'viewport' },
  }));

  it('maps the active swipe direction to its data attribute', () => {
    expect(toastRootStateAttributesMapping.swipeDirection!('left')).toEqual({
      'data-swipe-direction': 'left',
    });
  });

  it('sets the vertical offset CSS variable', async () => {
    const user = userEvent.setup();
    render(ToastRootHost);

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    expect(screen.getByTestId('root').style.getPropertyValue('--toast-offset-y')).not.toBe('');
  });

  it('keeps dynamic title and description ids synchronized with mounted label parts', async () => {
    const user = userEvent.setup();
    render(ToastRootHost, { mode: 'dynamic-labels' });

    const root = screen.getByTestId('root');

    expect(root).toHaveAttribute('aria-labelledby', screen.getByTestId('title').id);
    expect(root).toHaveAttribute('aria-describedby', screen.getByTestId('description').id);

    await user.click(screen.getByRole('button', { name: 'explicit' }));
    await tick();
    expect(root).toHaveAttribute('aria-labelledby', screen.getByTestId('title').id);
    expect(root).toHaveAttribute('aria-describedby', screen.getByTestId('description').id);
    expect(screen.getByTestId('title')).toHaveTextContent('Explicit title');
    expect(screen.getByTestId('description')).toHaveTextContent('Explicit description');

    await user.click(screen.getByRole('button', { name: 'none' }));
    await tick();
    expect(root).not.toHaveAttribute('aria-labelledby');
    expect(root).not.toHaveAttribute('aria-describedby');

    await user.click(screen.getByRole('button', { name: 'restore' }));
    await tick();
    expect(root).toHaveAttribute('aria-labelledby', screen.getByTestId('title').id);
    expect(root).toHaveAttribute('aria-describedby', screen.getByTestId('description').id);
    expect(screen.getByTestId('title')).toHaveTextContent('Toast title');
    expect(screen.getByTestId('description')).toHaveTextContent('Toast description');
  });

  it('ignores Escape when focus is in portaled content', async () => {
    const user = userEvent.setup();
    render(ToastRootHost, { mode: 'portaled-escape' });

    await user.click(screen.getByRole('button', { name: 'add' }));
    await tick();

    screen.getByTestId('portaled').focus();
    await user.keyboard('{Escape}');
    await tick();

    expect(screen.queryByTestId('root')).not.toBe(null);
  });

  describe('drag behavior regression', () => {
    it('resets drag state after releasing a far swipe even when the release lands on the document', async () => {
      render(ToastRootHost, { mode: 'drag' });

      await fireEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await tick();

      const toastElement = screen.getByTestId('toast-root');

      simulateSwipe(toastElement, 300, 100, -5000, 100, document);
      await tick();

      expect(toastElement).not.toHaveAttribute('data-swiping');
      expect(toastElement).not.toHaveAttribute('data-swipe-direction');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
      expect(toastElement.style.transition).toBe('');
      expect(toastElement.style.transform).toBe('');

      simulateSwipe(toastElement, 100, 100, 150, 100);
      await tick();

      await waitFor(() => {
        expect(screen.queryByTestId('toast-root')).toBe(null);
      });
    });

    it('resets drag state after a document pointercancel', async () => {
      render(ToastRootHost, { mode: 'drag' });

      await fireEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await tick();

      const toastElement = screen.getByTestId('toast-root');

      await fireEvent.pointerDown(toastElement, {
        clientX: 100,
        clientY: 100,
        button: 0,
        bubbles: true,
        pointerId: 1,
      });
      await fireEvent.pointerMove(toastElement, {
        clientX: 101,
        clientY: 100,
        bubbles: true,
        pointerId: 1,
      });
      await fireEvent.pointerMove(toastElement, {
        clientX: 200,
        clientY: 100,
        bubbles: true,
        pointerId: 1,
      });
      await tick();

      expect(toastElement).toHaveAttribute('data-swiping');
      expect(toastElement).toHaveAttribute('data-swipe-direction', 'right');

      await fireEvent.pointerCancel(document, {
        clientX: 200,
        clientY: 100,
        bubbles: true,
        pointerId: 1,
      });
      await tick();

      expect(screen.queryByTestId('toast-root')).not.toBe(null);
      expect(toastElement).not.toHaveAttribute('data-swiping');
      expect(toastElement).not.toHaveAttribute('data-swipe-direction');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-x')).toBe('0px');
      expect(toastElement.style.getPropertyValue('--toast-swipe-movement-y')).toBe('0px');
      expect(toastElement.style.transition).toBe('');
      expect(toastElement.style.transform).toBe('');
    });
  });

  describe('object identity', () => {
    it('works correctly when toast objects are recreated (not referentially equal)', async () => {
      render(ToastRootHost, { mode: 'recreated-single' });

      await fireEvent.click(screen.getByRole('button', { name: 'add toast' }));
      await tick();

      const toastElement = await screen.findByTestId('toast-root');

      await waitFor(() => {
        const toastIndex = toastElement.style.getPropertyValue('--toast-index');
        expect(toastIndex).toBe('0');
      });

      await fireEvent.click(screen.getByTestId('toast-close'));
      await tick();

      await waitFor(() => {
        expect(screen.queryByTestId('toast-root')).toBe(null);
      });
    });

    it('correctly calculates indices for multiple toasts with recreated objects', async () => {
      render(ToastRootHost, { mode: 'recreated-multi' });

      await fireEvent.click(screen.getByRole('button', { name: 'add toasts' }));
      await tick();

      const toasts = await screen.findAllByTestId(/^toast-/);
      expect(toasts).toHaveLength(3);

      await waitFor(() => {
        const toastIndexes = toasts.map((toastEl) =>
          parseInt(toastEl.style.getPropertyValue('--toast-index'), 10),
        );
        expect(toastIndexes.every((toastIndex) => toastIndex >= 0)).toBe(true);
      });
    });
  });
});
