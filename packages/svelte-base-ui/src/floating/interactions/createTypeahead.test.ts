import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import CreateTypeaheadHost from '../__fixtures__/CreateTypeaheadHost.svelte';

describe('useTypeahead', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('passes the matching keydown event to onMatch', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onMatch = vi.fn();

    render(CreateTypeaheadHost, { props: { onMatch } });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('t');

    expect(onMatch).toHaveBeenCalledTimes(1);
    expect(onMatch.mock.lastCall?.[0]).toBe(1);
    expect(onMatch.mock.lastCall?.[1]?.type).toBe('keydown');
    expect(onMatch.mock.lastCall?.[1]?.key).toBe('t');
  });

  it('rapidly focuses list items when they start with the same letter', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, { props: { onMatch: spy } });

    await user.click(screen.getByRole('combobox'));

    await user.keyboard('t');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));

    await user.keyboard('t');
    expect(spy).toHaveBeenLastCalledWith(2, expect.any(KeyboardEvent));

    await user.keyboard('t');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });

  it('bails out of rapid focus of first letter if the list contains a string that starts with two of the same letter', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: { onMatch: spy, list: ['apple', 'aaron', 'apricot'] },
    });

    await user.click(screen.getByRole('combobox'));

    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));

    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));

    await user.keyboard('a');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('starts from the current activeIndex and correctly loops', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: { onMatch: spy, list: ['Toy Story 2', 'Toy Story 3', 'Toy Story 4'] },
    });

    await user.click(screen.getByRole('combobox'));

    await user.keyboard('t');
    await user.keyboard('o');
    await user.keyboard('y');
    expect(spy).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));

    spy.mockReset();

    await user.keyboard('t');
    await user.keyboard('o');
    await user.keyboard('y');
    expect(spy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(750);

    await user.keyboard('t');
    await user.keyboard('o');
    await user.keyboard('y');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));

    vi.advanceTimersByTime(750);

    await user.keyboard('t');
    await user.keyboard('o');
    await user.keyboard('y');
    expect(spy).toHaveBeenLastCalledWith(2, expect.any(KeyboardEvent));

    vi.advanceTimersByTime(750);

    await user.keyboard('t');
    await user.keyboard('o');
    await user.keyboard('y');
    expect(spy).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));
  });

  it('capslock characters continue to match', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, { props: { onMatch: spy } });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('{CapsLock}t');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });

  it('does not depend on locale-sensitive lowercasing', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const toLocaleLowerCase = String.prototype.toLocaleLowerCase;
    const toLocaleLowerCaseSpy = vi
      .spyOn(String.prototype, 'toLocaleLowerCase')
      .mockImplementation(function lowerWithTurkishLocale(this: string) {
        return toLocaleLowerCase.call(this, 'tr');
      });

    try {
      const spy = vi.fn();
      render(CreateTypeaheadHost, { props: { onMatch: spy, list: ['Istanbul'] } });

      await user.click(screen.getByRole('combobox'));
      await user.keyboard('i');
      expect(spy).toHaveBeenLastCalledWith(0, expect.any(KeyboardEvent));
    } finally {
      toLocaleLowerCaseSpy.mockRestore();
    }
  });

  it('matches when focus is within reference', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: { mode: 'nested-input', onMatch: spy, list: ['one', 'two', 'three'] },
    });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('t');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });

  it('matches when focus is within floating', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: { mode: 'nested-input', onMatch: spy, list: ['one', 'two', 'three'] },
    });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('t');

    const option = await screen.findByRole('option', { selected: true });
    expect(option.textContent?.trim()).toBe('two');
    option.focus();
    expect(option).toHaveFocus();

    await user.keyboard('h');
    expect((await screen.findByRole('option', { selected: true })).textContent?.trim()).toBe(
      'three',
    );
  });

  it('onTyping is called with typing activity', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, { props: { onTyping: spy, list: ['one', 'two', 'three'] } });

    screen.getByRole('combobox').focus();
    await user.keyboard('t');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(true);

    vi.advanceTimersByTime(750);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledWith(false);
  });

  it('onTyping is called when the popup closes without moving focus', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    const { rerender } = render(CreateTypeaheadHost, { props: { open: true, onTyping: spy } });

    expect(spy).not.toHaveBeenCalled();

    screen.getByRole('combobox').focus();
    await user.keyboard('t');
    expect(spy.mock.calls).toEqual([[true]]);

    await rerender({ open: false, onTyping: spy });
    expect(spy.mock.calls).toEqual([[true], [false]]);

    vi.advanceTimersByTime(750);
    expect(spy.mock.calls).toEqual([[true], [false]]);

    await rerender({ open: true, onTyping: spy });
    expect(spy.mock.calls).toEqual([[true], [false]]);
  });

  it('skips hidden items when matching with elementsRef', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: {
        mode: 'elements-ref',
        list: ['apple', 'apricot', 'banana'],
        hiddenIndices: [0],
        onMatch: spy,
      },
    });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });

  it('does not let hidden double-letter items block rapid cycling with elementsRef', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: {
        mode: 'elements-ref',
        list: ['aaron', 'apple', 'avocado'],
        hiddenIndices: [0],
        onMatch: spy,
      },
    });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));

    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(2, expect.any(KeyboardEvent));
  });

  it('skips visibility:hidden items when matching with elementsRef', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const spy = vi.fn();
    render(CreateTypeaheadHost, {
      props: {
        mode: 'elements-ref',
        list: ['apple', 'apricot', 'banana'],
        onMatch: spy,
      },
    });

    const apple = screen.getByRole('option', { name: 'apple' });
    apple.style.visibility = 'hidden';

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('a');
    expect(spy).toHaveBeenLastCalledWith(1, expect.any(KeyboardEvent));
  });
});
