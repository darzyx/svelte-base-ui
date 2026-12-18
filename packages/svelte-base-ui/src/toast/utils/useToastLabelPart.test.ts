import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import ToastLabelPartHost from '../__fixtures__/ToastLabelPartHost.svelte';

interface LabelPartCase {
  name: string;
  field: 'title' | 'description';
  attribute: string;
}

const cases: LabelPartCase[] = [
  { name: 'Toast.Title', field: 'title', attribute: 'aria-labelledby' },
  { name: 'Toast.Description', field: 'description', attribute: 'aria-describedby' },
];

describe('useToastLabelPart', () => {
  describe.each(cases)('<$name />', ({ field, attribute }) => {
    it('throws a descriptive error when rendered outside <Toast.Root>', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        expect(() => render(ToastLabelPartHost, { part: field, mode: 'outside-root' })).toThrow(
          'Base UI: ToastRootContext is missing. Toast parts must be used within <Toast.Root>.',
        );
      } finally {
        errorSpy.mockRestore();
      }
    });

    it(`renders the toast ${field} by default`, async () => {
      const user = userEvent.setup();
      render(ToastLabelPartHost, { part: field, mode: 'manager' });

      await user.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.getByTestId(field)).toHaveTextContent(field);
    });

    it(`adds ${attribute} to the root element`, async () => {
      const user = userEvent.setup();
      render(ToastLabelPartHost, { part: field, mode: 'manager' });

      await user.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.getByTestId('root')).toHaveAttribute(attribute, screen.getByTestId(field).id);
    });

    it('does not render if it has no children', async () => {
      const user = userEvent.setup();
      render(ToastLabelPartHost, {
        part: field,
        mode: 'manager',
        addOptions: { [field]: undefined },
      });

      await user.click(screen.getByRole('button', { name: 'add' }));
      await tick();

      expect(screen.getByTestId('root')).not.toHaveAttribute(attribute);
      expect(screen.queryByTestId(field)).toBe(null);
    });

    it('renders a numeric zero child', () => {
      render(ToastLabelPartHost, { part: field, mode: 'zero-child' });

      expect(screen.getByText('0')).toBeInTheDocument();
    });

    describe('prop: render', () => {
      it(`wires ${attribute} to a part rendered through the render prop`, () => {
        render(ToastLabelPartHost, {
          part: field,
          mode: 'render-wires-id',
          toast: { id: 'test', [field]: 'Toast content' },
        });

        expect(screen.getByTestId('root')).toHaveAttribute(
          attribute,
          screen.getByText('render prop content').id,
        );
      });

      it(`wires ${attribute} to the id of the render element`, async () => {
        render(ToastLabelPartHost, {
          part: field,
          mode: 'render-custom-id',
          toast: { id: 'test', [field]: 'Toast content' },
        });
        await tick();

        expect(screen.getByText('render prop content')).toHaveAttribute('id', 'custom');
        expect(screen.getByTestId('root')).toHaveAttribute(attribute, 'custom');
      });

      it(`does not add ${attribute} when the render element removes the id`, async () => {
        render(ToastLabelPartHost, {
          part: field,
          mode: 'render-undefined-id',
          toast: { id: 'test', [field]: 'Toast content' },
        });
        await tick();

        expect(screen.getByText('render prop content')).not.toHaveAttribute('id');
        expect(screen.getByTestId('root')).not.toHaveAttribute(attribute);
      });

      it(`renders the toast ${field} through a childless render prop`, () => {
        render(ToastLabelPartHost, {
          part: field,
          mode: 'render-with-content',
          toast: { id: 'test', [field]: 'Toast content' },
        });

        expect(screen.getByText('Toast content')).toBeInTheDocument();
      });

      it('does not render a childless render prop when there is no content', () => {
        render(ToastLabelPartHost, { part: field, mode: 'render-empty' });

        expect(screen.queryByTestId('part-render')).toBe(null);
        expect(screen.getByTestId('root')).not.toHaveAttribute(attribute);
      });
    });

    it(`clears ${attribute} from the root when the content is removed`, async () => {
      const user = userEvent.setup();
      render(ToastLabelPartHost, { part: field, mode: 'clear-content' });

      const rootElement = screen.getByTestId('root');
      expect(rootElement).toHaveAttribute(attribute, 'part');

      await user.click(screen.getByRole('button', { name: 'clear' }));
      await tick();

      expect(screen.queryByText('Toast content')).toBe(null);
      expect(rootElement).not.toHaveAttribute(attribute);
    });

    it('does not let an older part cleanup clear a newer part', async () => {
      const { rerender } = render(ToastLabelPartHost, {
        part: field,
        mode: 'two-parts',
        parts: 'old',
      });

      const root = screen.getByTestId('root');
      expect(root).toHaveAttribute(attribute, 'old-part');

      await rerender({ part: field, mode: 'two-parts', parts: 'both' });
      await tick();
      expect(root).toHaveAttribute(attribute, 'new-part');

      await rerender({ part: field, mode: 'two-parts', parts: 'new' });
      await tick();
      expect(root).toHaveAttribute(attribute, 'new-part');
    });

    it('does not let an older part without an id clear a newer part', async () => {
      const { rerender } = render(ToastLabelPartHost, {
        part: field,
        mode: 'two-parts-remove-old-id',
        removeOldId: false,
      });

      const root = screen.getByTestId('root');
      expect(root).toHaveAttribute(attribute, 'new-part');

      await rerender({
        part: field,
        mode: 'two-parts-remove-old-id',
        removeOldId: true,
      });
      await tick();
      expect(root).toHaveAttribute(attribute, 'new-part');
    });
  });
});
