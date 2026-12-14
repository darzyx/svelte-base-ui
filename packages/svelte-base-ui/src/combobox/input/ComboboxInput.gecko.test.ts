import { expect, vi, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import InputHost from './__fixtures__/InputHost.svelte';

vi.mock('../../utils/platform/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/platform/index.js')>();
  return {
    ...actual,
    platform: {
      ...actual.platform,
      engine: {
        ...actual.platform.engine,
        gecko: true,
      },
    },
  };
});

describe('<Combobox.Input /> in Gecko RTL', () => {
  it('uses Gecko RTL caret positions for Home and End', async () => {
    const user = userEvent.setup();
    render(InputHost, { mode: 'gecko-rtl' });

    const input = screen.getByRole('combobox') as HTMLInputElement;
    input.focus();

    await user.keyboard('{Home}');
    expect(input.selectionStart).toBe(input.value.length);

    await user.keyboard('{End}');
    expect(input.selectionStart).toBe(0);
  });
});
