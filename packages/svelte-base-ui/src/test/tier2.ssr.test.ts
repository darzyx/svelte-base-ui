import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import CheckboxTestHost from '../checkbox/__fixtures__/CheckboxTestHost.svelte';
import RadioTestHost from '../radio/__fixtures__/RadioTestHost.svelte';
import ToolbarTestHost from '../toolbar/__fixtures__/ToolbarTestHost.svelte';
import CollapsibleTestHost from '../collapsible/__fixtures__/CollapsibleTestHost.svelte';
import AccordionTestHost from '../accordion/__fixtures__/AccordionTestHost.svelte';
import TabsTestHost from '../tabs/__fixtures__/TabsTestHost.svelte';

describe('Tier 1C & Tier 2 SSR rendering', () => {
  it('renders Checkbox, CheckboxGroup, Radio, RadioGroup, Toolbar, ToggleGroup, Toggle, Collapsible, Accordion, and Tabs on the server', () => {
    expect(render(CheckboxTestHost, { props: { mode: 'parent' } }).body).toContain(
      'role="checkbox"',
    );
    expect(render(RadioTestHost, { props: { defaultValue: 'apple' } }).body).toContain(
      'role="radiogroup"',
    );
    expect(render(ToolbarTestHost, { props: { mode: 'toolbar' } }).body).toContain(
      'role="toolbar"',
    );
    expect(render(CollapsibleTestHost, { props: { defaultOpen: true } }).body).toContain(
      'Collapsible body',
    );
    expect(render(AccordionTestHost, { props: { defaultValue: ['one'] } }).body).toContain(
      'Panel One',
    );
    const tabsSsr = render(TabsTestHost, { props: { renderBeforeHydration: true } }).body;
    expect(tabsSsr).toContain('role="tablist"');
    expect(tabsSsr).toContain('<script>');
  });
});
