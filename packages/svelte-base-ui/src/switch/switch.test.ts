import { describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Switch } from '../index.js';
import { describeConformance } from '../test/describeConformance.js';
import { renderAndHydrate } from '../test/hydrate.js';
import SwitchTestHost from './__fixtures__/SwitchTestHost.svelte';

describe('<Switch.Root />', () => {
  describeConformance(Switch.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
    renderTag: 'span',
    isButtonLike: true,
  }));

  describe('<Switch.Thumb />', () => {
    describeConformance(Switch.Thumb, () => ({
      refInstanceof: window.HTMLSpanElement,
      wrapper: Switch.Root,
      renderTag: 'span',
    }));
  });

  describe('interactions', () => {
    it('changes state when clicked and updates data attributes on root and thumb', async () => {
      const { getByRole, getByTestId } = render(SwitchTestHost, { withThumb: true });
      const switchEl = getByRole('switch');
      const thumb = getByTestId('thumb');

      expect(switchEl).toHaveAttribute('aria-checked', 'false');
      expect(switchEl).toHaveAttribute('data-unchecked', '');
      expect(thumb).toHaveAttribute('data-unchecked', '');

      await fireEvent.click(switchEl);

      expect(switchEl).toHaveAttribute('aria-checked', 'true');
      expect(switchEl).toHaveAttribute('data-checked', '');
      expect(switchEl).not.toHaveAttribute('data-unchecked');
      expect(thumb).toHaveAttribute('data-checked', '');
      expect(thumb).not.toHaveAttribute('data-unchecked');
    });

    it('updates state when underlying hidden input is toggled', async () => {
      const { getByRole } = render(SwitchTestHost);
      const switchEl = getByRole('switch');
      const input = getByRole('checkbox', { hidden: true });

      await fireEvent.click(input);
      expect(switchEl).toHaveAttribute('aria-checked', 'true');
    });

    it('activates via Space and Enter keys', async () => {
      const user = userEvent.setup();
      const { getByRole } = render(SwitchTestHost);
      const switchEl = getByRole('switch');

      await user.tab();
      expect(switchEl).toHaveFocus();

      await user.keyboard('[Space]');
      expect(switchEl).toHaveAttribute('aria-checked', 'true');

      await user.keyboard('[Enter]');
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
    });

    it('forwards keyboard modifier keys (shiftKey) in onCheckedChange eventDetails', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn((checked, eventDetails) => eventDetails);
      const { getByRole } = render(SwitchTestHost, { onCheckedChange: handleChange });
      const switchEl = getByRole('switch');

      await user.keyboard('{Shift>}');
      await user.click(switchEl);
      await user.keyboard('{/Shift}');

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.calls[0]![0]).toBe(true);
      expect((handleChange.mock.results[0]!.value.event as MouseEvent).shiftKey).toBe(true);
    });

    it('supports $bindable checked (even initially undefined) and cancels when eventDetails.cancel() is called', async () => {
      let observed: boolean | undefined = undefined;
      let shouldCancel = true;

      const { getByRole } = render(SwitchTestHost, {
        useBind: true,
        bindChecked: undefined,
        onBoundChange: (v: boolean | undefined) => {
          observed = v;
        },
        onCheckedChange: (_checked: boolean, details: { cancel: () => void }) => {
          if (shouldCancel) {
            details.cancel();
          }
        },
      });

      const switchEl = getByRole('switch');
      const input = getByRole('checkbox', { hidden: true }) as HTMLInputElement;

      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
      expect(input.checked).toBe(false);
      expect(observed).toBe(undefined);

      shouldCancel = false;
      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'true');
      expect(input.checked).toBe(true);
      expect(observed).toBe(true);
    });

    it('locks state and keeps hidden input synced when using a Svelte 5 function binding', async () => {
      const { getByRole } = render(SwitchTestHost, {
        useFunctionBindingLock: true,
        name: 'locked',
      });
      const switchEl = getByRole('switch');
      const input = getByRole('checkbox', { hidden: true }) as HTMLInputElement;

      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
      expect(input.checked).toBe(false);
    });

    it('propagates a single click to ancestors and respects stopPropagation()', async () => {
      const parentClick = vi.fn();
      const { getByRole, unmount } = render(SwitchTestHost, { withParentClick: parentClick });

      await fireEvent.click(getByRole('switch'));
      expect(parentClick).toHaveBeenCalledTimes(1);
      expect(getByRole('switch')).toHaveAttribute('aria-checked', 'true');
      unmount();

      const parentClick2 = vi.fn();
      const r2 = render(SwitchTestHost, {
        withParentClick: parentClick2,
        onclick: (event: MouseEvent) => event.stopPropagation(),
      });
      await fireEvent.click(r2.getByRole('switch'));
      expect(parentClick2).toHaveBeenCalledTimes(0);
      expect(r2.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    });

    it('honors preventBaseUIHandler() on onclick', async () => {
      const { getByRole } = render(SwitchTestHost, {
        onclick: (event: { preventBaseUIHandler: () => void }) => event.preventBaseUIHandler(),
      });
      const switchEl = getByRole('switch');

      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('props: disabled, readOnly, required, name, value, uncheckedValue, inputRef', () => {
    it('handles disabled state with aria-disabled and blocks clicks', async () => {
      const { getByRole } = render(SwitchTestHost, { disabled: true });
      const switchEl = getByRole('switch');
      expect(switchEl).not.toHaveAttribute('disabled');
      expect(switchEl).toHaveAttribute('aria-disabled', 'true');
      expect(switchEl).toHaveAttribute('data-disabled', '');

      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
    });

    it('handles readOnly state and blocks clicks', async () => {
      const { getByRole } = render(SwitchTestHost, { readOnly: true });
      const switchEl = getByRole('switch');
      expect(switchEl).toHaveAttribute('aria-readonly', 'true');
      expect(switchEl).toHaveAttribute('data-readonly', '');

      await fireEvent.click(switchEl);
      expect(switchEl).toHaveAttribute('aria-checked', 'false');
    });

    it('handles required, name, value, uncheckedValue, and bind:inputRef', () => {
      let capturedInput: HTMLInputElement | null = null;
      const { getByRole, container } = render(SwitchTestHost, {
        required: true,
        name: 'notifications',
        value: 'yes',
        uncheckedValue: 'no',
        onInputRef: (el: HTMLInputElement | null) => {
          capturedInput = el;
        },
      });
      const switchEl = getByRole('switch');
      const input = getByRole('checkbox', { hidden: true }) as HTMLInputElement;
      const hiddenUnchecked = container.querySelector<HTMLInputElement>('input[type="hidden"]');

      expect(switchEl).toHaveAttribute('aria-required', 'true');
      expect(switchEl).not.toHaveAttribute('name');
      expect(switchEl).not.toHaveAttribute('value');
      expect(input).toHaveAttribute('name', 'notifications');
      expect(input).toHaveAttribute('value', 'yes');
      expect(capturedInput).toBe(input);
      expect(hiddenUnchecked).not.toBeNull();
      expect(hiddenUnchecked).toHaveAttribute('name', 'notifications');
      expect(hiddenUnchecked).toHaveAttribute('value', 'no');
    });
  });

  describe('native <label> integration', () => {
    it('toggles when wrapping <label> is clicked and sets aria-labelledby', async () => {
      const user = userEvent.setup();
      const { getByRole, getByTestId } = render(SwitchTestHost, { labelMode: 'wrapping' });
      const switchEl = getByRole('switch');
      const label = getByTestId('label');

      expect(label.id).toBeTruthy();
      expect(switchEl).toHaveAttribute('aria-labelledby', label.id);

      await user.click(label);
      expect(switchEl).toHaveAttribute('aria-checked', 'true');
    });

    it('toggles when explicit <label for> is clicked', async () => {
      const user = userEvent.setup();
      const { getByRole, getByTestId } = render(SwitchTestHost, {
        labelMode: 'explicit',
        id: 'my-switch',
      });
      const switchEl = getByRole('switch');
      const label = getByTestId('label');

      expect(label.id).toBeTruthy();
      expect(switchEl).toHaveAttribute('aria-labelledby', label.id);

      await user.click(label);
      expect(switchEl).toHaveAttribute('aria-checked', 'true');
    });

    it('associates id with native <button> when nativeButton=true', async () => {
      const user = userEvent.setup();
      const { getByRole, getByTestId } = render(SwitchTestHost, {
        labelMode: 'native-button-label',
        id: 'native-switch',
      });
      const switchEl = getByRole('switch');
      const input = getByRole('checkbox', { hidden: true });

      expect(switchEl.tagName).toBe('BUTTON');
      expect(switchEl).toHaveAttribute('id', 'native-switch');
      expect(input).not.toHaveAttribute('id', 'native-switch');

      await user.click(getByTestId('label'));
      expect(switchEl).toHaveAttribute('aria-checked', 'true');
    });

    it('hydrates from real SSR markup without warnings and keeps root/input IDs distinct', async () => {
      const result = await renderAndHydrate({
        component: SwitchTestHost,
        props: { defaultChecked: true, name: 'notify', withThumb: true },
      });
      try {
        const switchEl = result.container.querySelector('[role="switch"]') as HTMLElement;
        const input = result.container.querySelector('input[type="checkbox"]') as HTMLInputElement;
        expect(switchEl).toHaveAttribute('aria-checked', 'true');
        expect(input.checked).toBe(true);
        expect(switchEl.id).toBeTruthy();
        expect(input.id).toBeTruthy();
        expect(switchEl.id).not.toBe(input.id);
      } finally {
        result.cleanup();
      }
    });
  });
});
