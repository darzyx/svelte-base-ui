import { describe, expect, it, vi } from 'vitest';
import { createAttachmentKey } from 'svelte/attachments';
import { mergeProps, mergePropsN } from './mergeProps.js';
import type { BaseUIEvent } from '../types/index.js';

describe('mergeProps', () => {
  it('merges DOM event handlers in right-to-left order', () => {
    const theirProps = {
      onclick: vi.fn(),
      onkeydown: vi.fn(),
    };
    const ourProps = {
      onclick: vi.fn(),
      onpaste: vi.fn(),
    };
    const merged = mergeProps<'button'>(ourProps, theirProps);

    merged.onclick?.(new MouseEvent('click') as any);
    merged.onkeydown?.(new KeyboardEvent('keydown') as any);
    merged.onpaste?.(new Event('paste') as any);

    expect(theirProps.onclick.mock.invocationCallOrder[0]!).toBeLessThan(
      ourProps.onclick.mock.invocationCallOrder[0]!,
    );
    expect(theirProps.onclick).toHaveBeenCalledTimes(1);
    expect(ourProps.onclick).toHaveBeenCalledTimes(1);
    expect(theirProps.onkeydown).toHaveBeenCalledTimes(1);
    expect(ourProps.onpaste).toHaveBeenCalledTimes(1);
  });

  it('merges multiple event handlers right-to-left', () => {
    const log: string[] = [];
    const merged = mergeProps<'button'>(
      { onclick: () => log.push('3') },
      { onclick: () => log.push('2') },
      { onclick: () => log.push('1') },
    );

    merged.onclick?.(new MouseEvent('click') as any);
    expect(log).toEqual(['1', '2', '3']);
  });

  it('skips undefined event handlers cleanly', () => {
    const log: string[] = [];
    const merged = mergeProps<'button'>(
      { onclick: () => log.push('3') },
      { onclick: undefined },
      { onclick: () => log.push('1') },
    );

    merged.onclick?.(new MouseEvent('click') as any);
    expect(log).toEqual(['1', '3']);
  });

  it('makes lone and first-position DOM event handlers preventable', () => {
    let prevented1 = false;
    const m1 = mergeProps<'button'>(
      {},
      {
        onmousedown(event) {
          event.preventBaseUIHandler();
          prevented1 = event.baseUIHandlerPrevented === true;
        },
      },
    );
    m1.onmousedown?.(new MouseEvent('mousedown') as any);
    expect(prevented1).toBe(true);

    let prevented2 = false;
    const m2 = mergePropsN<'button'>([
      {
        onmousedown(event) {
          event.preventBaseUIHandler();
          prevented2 = event.baseUIHandlerPrevented === true;
        },
      },
      { id: 'btn' },
    ]);
    m2.onmousedown?.(new MouseEvent('mousedown') as any);
    expect(prevented2).toBe(true);
  });

  it('prevents earlier handlers when preventBaseUIHandler() is called', () => {
    const log: string[] = [];
    const merged = mergeProps<'button'>(
      { onclick: () => log.push('2') },
      {
        onclick(event: BaseUIEvent<MouseEvent>) {
          event.preventBaseUIHandler();
          log.push('1');
        },
      },
      { onclick: () => log.push('0') },
    );

    merged.onclick?.(new MouseEvent('click') as any);
    expect(log).toEqual(['0', '1']);
  });

  it('merges custom non-DOM callbacks and forwards all arguments', () => {
    const log: Array<[string, boolean, { reason: string }]> = [];
    const details = { reason: 'test' };
    const merged = mergeProps<any>(
      {
        onOpenChange(open: boolean, d: { reason: string }) {
          log.push(['ours', open, d]);
        },
      },
      {
        onOpenChange(open: boolean, d: { reason: string }) {
          log.push(['theirs', open, d]);
        },
      },
    );

    merged.onOpenChange(true, details);
    expect(log).toEqual([
      ['theirs', true, details],
      ['ours', true, details],
    ]);
  });

  it('merges class strings and Svelte ClassValue arrays/objects rightmost first', () => {
    const merged = mergeProps<'div'>(
      { class: ['base', { active: true, hidden: false }] },
      { class: 'external' },
    );
    expect(merged.class).toBe('external base active');
  });

  it('merges style objects and CSS strings with rightmost precedence', () => {
    const merged = mergeProps<'div'>(
      { style: { color: 'blue', backgroundColor: 'blue', '--anchor-width': '100px' } },
      { style: 'color: red; z-index: 10' },
    );
    expect(merged.style).toBe('color: red; background-color: blue; --anchor-width: 100px; z-index: 10');
  });

  it('preserves distinct Symbol attachment keys via Reflect.ownKeys without altering function identity', () => {
    const keyA = createAttachmentKey();
    const keyB = createAttachmentKey();
    const fnA = vi.fn();
    const fnB = vi.fn();

    const merged = mergeProps<any>({ [keyA]: fnA, id: 'a' }, { [keyB]: fnB, id: 'b' });

    expect(merged.id).toBe('b');
    expect(merged[keyA]).toBe(fnA);
    expect(merged[keyB]).toBe(fnB);
  });

  it('composes colliding Symbol attachment keys and runs cleanups in reverse order', () => {
    const sharedKey = createAttachmentKey();
    const log: string[] = [];

    const merged = mergeProps<any>(
      {
        [sharedKey]: () => {
          log.push('mount-a');
          return () => log.push('cleanup-a');
        },
      },
      {
        [sharedKey]: () => {
          log.push('mount-b');
          return () => log.push('cleanup-b');
        },
      },
    );

    const el = document.createElement('div');
    const cleanup = merged[sharedKey](el);
    expect(log).toEqual(['mount-a', 'mount-b']);
    cleanup();
    expect(log).toEqual(['mount-a', 'mount-b', 'cleanup-b', 'cleanup-a']);
  });

  it('caches composed attachment identity across repeated merges of colliding symbol keys', () => {
    const sharedKey = createAttachmentKey();
    const fnA = vi.fn();
    const fnB = vi.fn();

    const m1 = mergeProps<any>({ [sharedKey]: fnA, 'data-step': '1' }, { [sharedKey]: fnB });
    const m2 = mergeProps<any>({ [sharedKey]: fnA, 'data-step': '2' }, { [sharedKey]: fnB });

    expect(m1[sharedKey]).toBe(m2[sharedKey]);
  });

  it('caches wrapped and merged event handlers to prevent listener churn across state changes', () => {
    const onFocusA = vi.fn();
    const onFocusB = vi.fn();

    const m1 = mergeProps<'div'>({ onfocus: onFocusA, style: 'opacity: 0' }, { onfocus: onFocusB });
    const m2 = mergeProps<'div'>({ onfocus: onFocusA, style: 'opacity: 1' }, { onfocus: onFocusB });
    expect(m1.onfocus).toBe(m2.onfocus);

    const w1 = mergeProps<'div'>({ onfocus: onFocusA, id: '1' }, {});
    const w2 = mergeProps<'div'>({ onfocus: onFocusA, id: '2' }, {});
    expect(w1.onfocus).toBe(w2.onfocus);
  });

  it('preserves quoted semicolons and ms vendor prefixes when merging styles', () => {
    const merged = mergeProps<'div'>(
      { style: 'content: "a;b"; color: blue' },
      { style: { msTransform: 'scale(1)', color: 'red' } as any },
    );
    expect(merged.style).toBe('content: "a;b"; color: red; -ms-transform: scale(1)');
  });

  it('supports props getter functions without mutating returned objects', () => {
    const shared = { class: 'base' };
    const result = mergeProps<'div'>(() => shared, { class: 'next' });
    expect(result).toEqual({ class: 'next base' });
    expect(shared).toEqual({ class: 'base' });
  });
});
