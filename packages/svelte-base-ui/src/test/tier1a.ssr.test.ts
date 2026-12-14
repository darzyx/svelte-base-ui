import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import { Separator } from '../separator/index.js';
import ButtonTestHost from '../button/__fixtures__/ButtonTestHost.svelte';
import AvatarTestHost from '../avatar/__fixtures__/AvatarTestHost.svelte';
import ProgressTestHost from '../progress/__fixtures__/ProgressTestHost.svelte';
import MeterTestHost from '../meter/__fixtures__/MeterTestHost.svelte';

describe('Tier 1A display primitives SSR', () => {
  it('renders Separator, Button, Avatar, Progress, and Meter cleanly on the server', () => {
    expect(render(Separator, { props: { orientation: 'vertical' } }).body).toContain(
      'aria-orientation="vertical"',
    );
    expect(render(ButtonTestHost, { props: { label: 'Go' } }).body).toContain('Go');
    expect(render(AvatarTestHost).body).toContain('JD');
    expect(render(ProgressTestHost, { props: { value: 40 } }).body).toContain('role="progressbar"');
    expect(render(MeterTestHost, { props: { value: 75 } }).body).toContain('role="meter"');
  });
});
