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

  // Remaining 1:1 upstream mergeProps.test.ts cases
  it('makes a lone obscure DOM event handler preventable', () => {
    let prevented = false;
    const merged = mergeProps<'button'>(
      {},
      {
        oncontextmenu(event) {
          event.preventBaseUIHandler();
          prevented = event.baseUIHandlerPrevented === true;
        },
      },
    );
    merged.oncontextmenu?.(new MouseEvent('contextmenu') as any);
    expect(prevented).toBe(true);
  });

  it('merges styles with undefined and omits style when both are undefined', () => {
    expect(mergeProps<'button'>({}, { style: { color: 'red' } }).style).toBe('color: red');
    expect(mergeProps<'button'>({}, {}).style).toBe(undefined);
  });

  it('merges multiple classes rightmost first, handles undefined, and omits when both undefined', () => {
    expect(
      mergeProps<'div'>({ class: 'class-1' }, { class: 'class-2' }, { class: 'class-3' }).class,
    ).toBe('class-3 class-2 class-1');
    expect(mergeProps<'button'>({}, { class: 'external-class' }).class).toBe('external-class');
    expect(mergeProps<'button'>({}, {}).class).toBe(undefined);
  });

  it('does not prevent internal handler if event.preventBaseUIHandler() is not called', () => {
    let ran = false;
    const merged = mergeProps<'button'>(
      { onclick() {} },
      {
        onclick() {
          ran = true;
        },
      },
    );
    merged.onclick?.(new MouseEvent('click') as any);
    expect(ran).toBe(true);
  });

  it('prevents all earlier internal handlers if event.preventBaseUIHandler() is called', () => {
    let ran = false;
    const merged = mergeProps<'button'>(
      {
        onclick() {
          ran = true;
        },
      },
      {
        onclick() {
          ran = true;
        },
      },
      {
        onclick(event) {
          event.preventBaseUIHandler();
        },
      },
    );
    merged.onclick?.(new MouseEvent('click') as any);
    expect(ran).toBe(false);
  });

  it.each([
    { name: 'a boolean', eventArgument: true },
    { name: 'a number', eventArgument: 13 },
    { name: 'a string', eventArgument: 'newValue' },
    { name: 'an object', eventArgument: { key: 'value' } },
    { name: 'an array', eventArgument: ['value'] },
    { name: 'a function', eventArgument: () => 'value' },
  ])('handles non-standard event handlers called with $name', ({ eventArgument }) => {
    const log: string[] = [];
    const merged = mergeProps<any>(
      { onValueChange: () => log.push('1') },
      { onValueChange: () => log.push('0') },
    );
    merged.onValueChange(eventArgument);
    expect(log).toEqual(['0', '1']);
  });

  it('forwards all arguments for a lone non-standard event handler', () => {
    const handler = vi.fn();
    const merged = mergeProps<any>({}, { onOpenChange: handler });
    const eventDetails = { reason: 'test' };
    merged.onOpenChange?.(true, eventDetails);
    expect(handler).toHaveBeenCalledWith(true, eventDetails);
  });

  it('forwards additional arguments for DOM event handlers', () => {
    const log: Array<[string, string]> = [];
    const merged = mergeProps<any>(
      {
        onmousedown(_event: BaseUIEvent<MouseEvent>, details: { reason: string }) {
          log.push(['ours', details.reason]);
        },
      },
      {
        onmousedown(_event: BaseUIEvent<MouseEvent>, details: { reason: string }) {
          log.push(['theirs', details.reason]);
        },
      },
    );
    merged.onmousedown?.(new MouseEvent('mousedown') as any, { reason: 'pointer' });
    expect(log).toEqual([
      ['theirs', 'pointer'],
      ['ours', 'pointer'],
    ]);
  });

  it('merges internal props so later arguments override earlier ones', () => {
    const merged = mergeProps<'button'>(
      { title: 'internal title 2' },
      { title: 'internal title 1' },
      {},
    );
    expect(merged.title).toBe('internal title 1');
  });

  it('sets baseUIHandlerPrevented to true after calling preventBaseUIHandler()', () => {
    let observedFlag: boolean | undefined;
    const merged = mergeProps<'button'>(
      { onclick() {} },
      {
        onclick(event) {
          event.preventBaseUIHandler();
          observedFlag = event.baseUIHandlerPrevented;
        },
      },
    );
    merged.onclick?.(new MouseEvent('click') as any);
    expect(observedFlag).toBe(true);
  });

  describe('props getters', () => {
    it('calls the props getter with the props accumulated before it', () => {
      let observedProps: Record<string, any> | undefined;
      const propsGetter = vi.fn((props: Record<string, any>) => {
        observedProps = { ...props };
        return props;
      });

      mergeProps<'div'>({ id: '2', class: 'test-class' }, propsGetter, { id: '1', role: 'button' });
      expect(propsGetter).toHaveBeenCalledTimes(1);
      expect(observedProps).toEqual({ id: '2', class: 'test-class' });
    });

    it('calls the props getter with merged props accumulated before it', () => {
      let observedProps: Record<string, any> | undefined;
      const propsGetter = vi.fn((props: Record<string, any>) => {
        observedProps = { ...props };
        return props;
      });

      mergeProps<'div'>(
        { role: 'button', class: 'test-class' },
        { role: 'tab' },
        propsGetter,
        { id: 'one' },
      );
      expect(propsGetter).toHaveBeenCalledTimes(1);
      expect(observedProps).toEqual({ role: 'tab', class: 'test-class' });
    });

    it('calls the props getter with an empty object if no props precede it', () => {
      let observedProps: Record<string, any> | undefined;
      const propsGetter = vi.fn((props: Record<string, any>) => {
        observedProps = { ...props };
        return props;
      });

      mergeProps<'div'>(propsGetter, { id: '1' });
      expect(propsGetter).toHaveBeenCalledTimes(1);
      expect(observedProps).toEqual({});
    });

    it('accepts the result of the props getter as replacement', () => {
      const result = mergeProps<'div'>(
        { id: 'two', role: 'tab' },
        { id: 'one' },
        () => ({ class: 'test-class' }),
      );
      expect(result).toEqual({ class: 'test-class' });
    });

    it('does not automatically prevent handlers manually called by getter handlers', () => {
      const log: string[] = [];
      const merged = mergeProps<'button'>(
        { onclick: () => log.push('first-handler') },
        (props) => ({
          onclick(event: BaseUIEvent<MouseEvent>) {
            event.preventBaseUIHandler();
            log.push('getter-handler');
            props.onclick?.(new MouseEvent('click') as any);
          },
        }),
        { onclick: () => log.push('last-handler') },
      );
      merged.onclick?.(new MouseEvent('click') as any);
      expect(log).toEqual(['last-handler', 'getter-handler', 'first-handler']);
    });

    it('allows props getter handlers to check baseUIHandlerPrevented manually', () => {
      const log: string[] = [];
      const merged = mergeProps<'button'>(
        { onclick: () => log.push('first-handler') },
        (props) => ({
          onclick(event: BaseUIEvent<MouseEvent>) {
            event.preventBaseUIHandler();
            log.push('getter-handler');
            if (!event.baseUIHandlerPrevented) {
              props.onclick?.(new MouseEvent('click') as any);
            }
          },
        }),
        { onclick: () => log.push('last-handler') },
      );
      merged.onclick?.(new MouseEvent('click') as any);
      expect(log).toEqual(['last-handler', 'getter-handler']);
    });
  });
});
