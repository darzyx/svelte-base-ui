import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SwitchTestHost from './__fixtures__/SwitchTestHost.svelte';

const switchStyle = 'display: inline-block; width: 40px; height: 24px;';

describe('<Switch /> (browser)', () => {
  it('toggles in a real browser via click', async () => {
    const screen = await render(SwitchTestHost, { withThumb: true, style: switchStyle });
    const switchEl = screen.getByRole('switch').element() as HTMLElement;

    expect(switchEl.getAttribute('aria-checked')).toBe('false');
    await screen.getByRole('switch').click();
    expect(switchEl.getAttribute('aria-checked')).toBe('true');
  });

  it('submits expected FormData values for checked and uncheckedValue in a real form', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);

    const screen = await render(SwitchTestHost, {
      target: form,
      props: { name: 'alerts', uncheckedValue: 'off', style: switchStyle },
    });

    expect(new FormData(form).get('alerts')).toBe('off');

    await screen.getByRole('switch').click();
    expect(new FormData(form).get('alerts')).toBe('on');

    await screen.getByRole('switch').click();
    expect(new FormData(form).get('alerts')).toBe('off');

    form.remove();
  });
});
