import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import UseLabelControlHost from '../__fixtures__/UseLabelControlHost.svelte';
import UseLabelShadowHost from '../__fixtures__/UseLabelShadowHost.svelte';

describe('useLabel', () => {
  afterEach(() => {
    cleanup();
  });

  describe.each(['Select.Label', 'Combobox.Label', 'Field.Label'] as const)('%s', (labelType) => {
    it('focuses the trigger without opening the popup in the document', async () => {
      const user = userEvent.setup();
      render(UseLabelControlHost, { props: { labelType } });
      const trigger = screen.getByRole('combobox', { name: 'Country' });

      await user.click(screen.getByText('Country'));

      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it.each([false, true])(
      'focuses the trigger in its shadow root without opening the popup (outer matching ID: %s)',
      async (outerMatchingId) => {
        const user = userEvent.setup();
        const host = document.createElement('div');
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);
        document.body.appendChild(host);

        let outerInput: HTMLInputElement | null = null;
        if (outerMatchingId) {
          outerInput = document.createElement('input');
          outerInput.id = 'country';
          outerInput.setAttribute('aria-label', 'Unrelated control');
          document.body.appendChild(outerInput);
        }

        try {
          const { unmount } = render(UseLabelControlHost, {
            target: container,
            props: { labelType },
          });

          try {
            const trigger = within(container).getByRole('combobox', { name: 'Country' });

            await user.click(within(container).getByText('Country'));

            expect(shadowRoot.activeElement).toBe(trigger);
            expect(document.activeElement).toBe(host);
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
          } finally {
            unmount();
          }
        } finally {
          outerInput?.remove();
          host.remove();
        }
      },
    );
  });

  it('preserves native label activation inside a shadow root', async () => {
    const user = userEvent.setup();
    const host = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);
    document.body.appendChild(host);

    try {
      const { unmount } = render(UseLabelShadowHost, {
        target: container,
        props: { mode: 'native-shadow' },
      });

      try {
        const control = within(container).getByRole('textbox', { name: 'Name' });

        await user.click(within(container).getByText('Name'));

        expect(shadowRoot.activeElement).toBe(control);
      } finally {
        unmount();
      }
    } finally {
      host.remove();
    }
  });

  it('focuses a control in the light DOM from a label in a shadow root', async () => {
    const user = userEvent.setup();
    const host = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);
    document.body.appendChild(host);

    try {
      const { unmount } = render(UseLabelShadowHost, {
        props: { mode: 'light-control-shadow-label', labelContainer: container },
      });

      try {
        await user.click(within(container).getByText('Country'));

        expect(screen.getByRole('combobox')).toHaveFocus();
      } finally {
        unmount();
      }
    } finally {
      host.remove();
    }
  });

  it('focuses a control in an ancestor shadow root from a label in a nested shadow root', async () => {
    const user = userEvent.setup();
    const outerHost = document.createElement('div');
    const outerShadowRoot = outerHost.attachShadow({ mode: 'open' });
    const outerContainer = document.createElement('div');
    const innerHost = document.createElement('div');
    const innerContainer = document.createElement('div');
    innerHost.attachShadow({ mode: 'open' }).appendChild(innerContainer);
    outerShadowRoot.append(outerContainer, innerHost);
    document.body.appendChild(outerHost);

    try {
      const { unmount } = render(UseLabelShadowHost, {
        props: {
          mode: 'nested-shadow',
          labelContainer: innerContainer,
          triggerContainer: outerContainer,
        },
      });

      try {
        await user.click(within(innerContainer).getByText('Country'));

        expect(outerShadowRoot.activeElement).toBe(within(outerContainer).getByRole('combobox'));
      } finally {
        unmount();
      }
    } finally {
      outerHost.remove();
    }
  });

  it('does not throw when a label is clicked in a detached root', () => {
    const container = document.createElement('div');

    const { unmount } = render(UseLabelShadowHost, {
      target: container,
      props: { mode: 'detached' },
    });

    const errors: ErrorEvent[] = [];
    function handleError(event: ErrorEvent) {
      event.preventDefault();
      errors.push(event);
    }
    window.addEventListener('error', handleError);

    try {
      within(container).getByText('Country').click();
      expect(errors).toHaveLength(0);
    } finally {
      window.removeEventListener('error', handleError);
      unmount();
    }
  });

  it('does not focus the control when a composed click originates inside a nested button', () => {
    render(UseLabelShadowHost, { props: { mode: 'composed-nested-button' } });

    const button = screen.getByRole('button');
    const target = button.querySelector('span')?.shadowRoot?.querySelector('span');
    const control = screen.getByRole('textbox');

    expect(target).not.toBeNull();

    target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

    expect(control).not.toHaveFocus();
  });
});
