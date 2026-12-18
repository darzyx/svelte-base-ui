import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxRootWrapper from '../__fixtures__/ListboxRootWrapper.svelte';
import ListboxLabelHost from '../__fixtures__/ListboxLabelHost.svelte';

describe('<Listbox.Label />', () => {
  describeConformance(Listbox.Label, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ListboxRootWrapper,
  }));

  it('should wire aria-labelledby from Listbox.Label to Listbox.List', () => {
    render(ListboxLabelHost, { mode: 'basic' });

    const list = screen.getByRole('listbox');
    const labelId = list.getAttribute('aria-labelledby');
    expect(labelId).not.toBeNull();

    const label = document.getElementById(labelId!);
    expect(label).toHaveTextContent('Choose one');
  });

  it('stops labelling the list when it unmounts', async () => {
    const { rerender } = render(ListboxLabelHost, { mode: 'toggle', labelled: true });
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby');

    await rerender({ mode: 'toggle', labelled: false });

    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-labelledby');
  });

  it('labels and focuses a list that has its own id', () => {
    render(ListboxLabelHost, { mode: 'customListId' });

    const list = screen.getByRole('listbox', { name: 'Artists' });
    expect(list).toHaveAttribute('id', 'artists');
    const item = screen.getByRole('option', { name: 'a' });
    expect(item).not.toHaveFocus();

    fireEvent.click(screen.getByText('Artists'));

    expect(item).toHaveFocus();
  });

  it('does not focus a disabled list when pressed', async () => {
    const user = userEvent.setup();
    render(ListboxLabelHost, { mode: 'disabled', disabled: true });

    await user.click(screen.getByText('Artists'));

    expect(screen.getByRole('listbox')).not.toHaveFocus();
    expect(screen.getByRole('option')).not.toHaveFocus();
  });

  it('labels the list with the id of a custom rendered element', () => {
    render(ListboxLabelHost, { mode: 'customRenderId' });

    expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby', 'tracks-heading');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Tracks');
  });

  it('leaves the label of an enclosing Field to the Field control', () => {
    render(ListboxLabelHost, { mode: 'inField' });

    expect(screen.getByRole('textbox')).toHaveAccessibleName('Name');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Fonts');
  });
});
