import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import AttachmentStability from './__fixtures__/AttachmentStability.svelte';
import RenderUpstreamHost from './__fixtures__/RenderUpstreamHost.svelte';

describe('<Render />', () => {
  it.each([false, true])(
    'never tears down stable attachments when reactive state changes (useSnippet=%s)',
    async (useSnippet) => {
      const onMount = vi.fn();
      const onCleanup = vi.fn();

      const { getByTestId, rerender, unmount } = render(AttachmentStability, {
        active: false,
        onMount,
        onCleanup,
        useSnippet,
      });

      const el = getByTestId('target');
      expect(el).toHaveClass('is-idle');
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      await rerender({ active: true, onMount, onCleanup, useSnippet });
      expect(el).toHaveClass('is-active');
      expect(el).toHaveAttribute('data-active', '');
      // Critical ADR 003 invariant: attachment did NOT tear down or re-mount!
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      await rerender({ active: false, onMount, onCleanup, useSnippet });
      expect(el).toHaveClass('is-idle');
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(onCleanup).toHaveBeenCalledTimes(0);

      unmount();
      expect(onCleanup).toHaveBeenCalledTimes(1);
    },
  );

  it('honors event.preventBaseUIHandler() on merged DOM handlers', () => {
    const onInternalClick = vi.fn();
    const { getByTestId } = render(AttachmentStability, {
      onInternalClick,
      preventInternal: true,
    });

    fireEvent.click(getByTestId('target'));
    expect(onInternalClick).not.toHaveBeenCalled();
  });

  // 1:1 upstream useRender.test.tsx cases
  it('does not overwrite class in a render snippet when unspecified', () => {
    const { container } = render(RenderUpstreamHost, {
      useRenderSnippet: true,
      snippetKind: 'span-preserve-class',
      class: undefined,
    });
    expect(container.firstElementChild).toHaveAttribute('class', 'my-span ');
  });

  it('handles bind:ref and onRef consistently', () => {
    const seen: Array<HTMLElement | null> = [];
    const { container } = render(RenderUpstreamHost, {
      useRenderSnippet: true,
      snippetKind: 'span-basic',
      onRef1: (el: HTMLElement | null) => seen.push(el),
      onRef2: (el: HTMLElement | null) => seen.push(el),
    });
    expect(seen).toHaveLength(2);
    for (const el of seen) {
      expect(el).toBe(container.firstElementChild);
    }
  });

  describe('param: defaultTagName', () => {
    it('renders div by default when no defaultTagName and no render snippet are provided', () => {
      const { container } = render(RenderUpstreamHost, {});
      expect(container.firstElementChild).toHaveProperty('tagName', 'DIV');
    });

    it('renders the element with defaultTagName and updates reactively', async () => {
      const { container, rerender } = render(RenderUpstreamHost, { defaultTagName: 'div' });
      expect(container.firstElementChild).toHaveProperty('tagName', 'DIV');

      await rerender({ defaultTagName: 'span' });
      expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');
    });

    it('is overwritten by the render snippet', async () => {
      const { container, rerender } = render(RenderUpstreamHost, {
        defaultTagName: 'div',
        useRenderSnippet: true,
        snippetKind: 'span-basic',
      });
      expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');

      await rerender({
        defaultTagName: 'a',
        useRenderSnippet: true,
        snippetKind: 'span-basic',
      });
      expect(container.firstElementChild).toHaveProperty('tagName', 'SPAN');
    });
  });

  describe('state to data attributes', () => {
    it('converts state to data attributes automatically', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'button',
        state: { active: true, index: 42 },
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('data-active', '');
      expect(el).toHaveAttribute('data-index', '42');
    });

    it('handles undefined values in state', () => {
      const { container } = render(RenderUpstreamHost, {
        state: { defined: 'value', notDefined: undefined },
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('data-defined', 'value');
      expect(el).not.toHaveAttribute('data-notdefined');
    });

    it('merges state-based data attributes with existing props', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'button',
        state: { form: 'login' },
        class: 'btn-primary',
        elementProps: [{ id: 'submit-btn', 'data-existing': 'prop' }],
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('data-form', 'login');
      expect(el).toHaveAttribute('class', 'btn-primary');
      expect(el).toHaveAttribute('id', 'submit-btn');
      expect(el).toHaveAttribute('data-existing', 'prop');
    });

    it('props override state-based data attributes', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'button',
        state: { active: true },
        elementProps: [{ 'data-active': 'false' }],
      });
      expect(container.firstElementChild).toHaveAttribute('data-active', 'false');
    });

    it('handles empty state', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'span',
        state: {},
        class: 'test-class',
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('class', 'test-class');
      const dataAttrs = Array.from(el?.attributes ?? [], (a) => a.name).filter((n) =>
        n.startsWith('data-'),
      );
      expect(dataAttrs).toEqual([]);
    });

    it('handles undefined state', () => {
      const { container } = render(RenderUpstreamHost, {
        state: undefined,
        class: 'test-class',
        elementProps: [{ 'data-from-props': 'value' }],
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('class', 'test-class');
      expect(el).toHaveAttribute('data-from-props', 'value');
    });

    it('converts boolean values in state to data attributes', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'button',
        state: { active: true, disabled: false },
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('data-active', '');
      expect(el).not.toHaveAttribute('data-disabled');
    });

    it('converts number values in state to data attributes', () => {
      const { container } = render(RenderUpstreamHost, {
        state: { count: 0, index: 42, percentage: 99.9 },
      });
      const el = container.firstElementChild;
      expect(el).not.toHaveAttribute('data-count');
      expect(el).toHaveAttribute('data-index', '42');
      expect(el).toHaveAttribute('data-percentage', '99.9');
    });

    it('supports custom stateAttributesMapping for kebab-case conversion', () => {
      const { container } = render(RenderUpstreamHost, {
        defaultTagName: 'button',
        state: { isActive: true, itemCount: 5, userName: 'John' },
        stateAttributesMapping: {
          isActive: (value: boolean) => (value ? { 'data-is-active': '' } : null),
          itemCount: (value: number) => ({ 'data-item-count': value.toString() }),
          userName: (value: string) => ({ 'data-user-name': value }),
        },
      });
      const el = container.firstElementChild;
      expect(el).toHaveAttribute('data-is-active', '');
      expect(el).toHaveAttribute('data-item-count', '5');
      expect(el).toHaveAttribute('data-user-name', 'John');
    });
  });
});
