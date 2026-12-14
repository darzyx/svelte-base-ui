import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { renderAndHydrate } from '../../test/hydrate.js';
import { Combobox } from '../index.js';
import CreateItemsHost from './__fixtures__/CreateItemsHost.svelte';

interface User {
  id: number;
  name: string;
}

const users: User[] = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Carol' },
];

interface ApiUser {
  id: string;
  name: string;
  role: string;
  email: string;
}

interface AssignmentResponse {
  users: ApiUser[];
  assigneeId: string | null;
}

const apiUsers: ApiUser[] = [
  { id: 'user-1', name: 'Alice', role: 'Engineer', email: 'alice@example.com' },
  { id: 'user-2', name: 'Bob', role: 'Product manager', email: 'bob@example.com' },
  { id: 'user-3', name: 'Carol', role: 'Designer', email: 'carol@example.com' },
];

const getUserId = (user: User) => user.id;
const getUserName = (user: User) => user.name;
const getTypeaheadLabel = (user: User) => (user.id === 2 ? 'Zebra' : 'Yak');

const userItems = Combobox.createItems(users, {
  getValue: (user) => user.id,
  getLabel: (user) => user.name,
});

interface Person {
  id: string;
  name: string;
}

const sharedPersonItems = Combobox.createItems([] as Person[], {
  getValue: (person: Person) => person.id,
  getLabel: (person: Person) => person.name,
});

describe('Combobox.createItems', () => {
  describe('collection', () => {
    it('rejects an items object that is not a collection', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        expect(() =>
          render(CreateItemsHost, { mode: 'invalid-items', items: { a: 'A' } as any }),
        ).toThrow(/not a collection/);
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('treats undefined data as the absence of items rather than as an empty list', () => {
      const pendingItems = Combobox.createItems(undefined as User[] | undefined, {
        getValue: getUserId,
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items: pendingItems,
        filteredItems: users,
        defaultValue: 2,
        defaultOpen: true,
      });

      expect(screen.getAllByRole('option')).toHaveLength(users.length);
    });
  });

  describe('integration', () => {
    it('uses the derived value for selection and resolves the label while closed', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        defaultOpen: true,
        onValueChange,
      });

      await user.click(screen.getByRole('option', { name: 'Bob' }));

      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('Bob');
    });

    it('supports rich API-loaded items with primitive ID values end to end', async () => {
      const user = userEvent.setup();
      let resolveAssignment = (_response: AssignmentResponse) => {};
      const assignmentRequest = new Promise<AssignmentResponse>((resolve) => {
        resolveAssignment = resolve;
      });
      const api = {
        loadAssignment: vi.fn(() => assignmentRequest),
        saveAssignee: vi.fn(async (_assigneeId: string | null) => {}),
      };

      render(CreateItemsHost, {
        mode: 'async-api',
        onLoadAssignment: api.loadAssignment,
        onSaveAssignee: api.saveAssignee,
      });

      const input = screen.getByTestId('input') as HTMLInputElement;
      expect(screen.queryByRole('option')).toBe(null);

      resolveAssignment({ users: apiUsers, assigneeId: 'user-2' });

      const bob = await screen.findByRole('option', { name: /Bob/ });
      expect(input).toHaveValue('Bob');
      expect(bob).toHaveAttribute('aria-selected', 'true');
      expect(bob).toHaveTextContent('Product manager');
      expect(bob).toHaveTextContent('bob@example.com');

      await user.clear(input);
      await user.type(input, 'car');

      const carol = screen.getByRole('option', { name: /Carol/ });
      expect(screen.queryByRole('option', { name: /Bob/ })).toBe(null);
      expect(carol).toHaveTextContent('Designer');
      expect(carol).toHaveTextContent('carol@example.com');

      await user.click(carol);

      expect(api.saveAssignee).toHaveBeenCalledWith('user-3');
      expect(input).toHaveValue('Carol');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await user.click(input);
      expect(await screen.findByRole('option', { name: /Carol/ })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('keeps separately fetched selected metadata outside paginated search results', async () => {
      const user = userEvent.setup();
      interface Employee {
        id: string;
        name: string;
        department: string;
      }

      const selectedEmployee: Employee = {
        id: 'employee-100000',
        name: 'Grace Hopper',
        department: 'Platform',
      };
      const firstPage: Employee[] = [
        { id: 'employee-1', name: 'Ada Lovelace', department: 'Research' },
        { id: 'employee-2', name: 'Alan Turing', department: 'Security' },
      ];
      const pageContainingSelection: Employee[] = [
        { id: 'employee-100000', name: 'Grace Hopper', department: 'Platform' },
        { id: 'employee-3', name: 'Margaret Hamilton', department: 'Flight software' },
      ];
      const onValueChange = vi.fn();

      const makeItems = (searchResults: Employee[]) =>
        Combobox.createItems(
          [
            selectedEmployee,
            ...searchResults.filter((e) => e.id !== selectedEmployee.id),
          ],
          { getValue: (e) => e.id, getLabel: (e) => e.name },
        );

      const { rerender } = render(CreateItemsHost, {
        items: makeItems(firstPage),
        filteredItems: firstPage,
        value: selectedEmployee.id,
        onValueChange,
        defaultOpen: true,
        withValue: true,
        richApi: true,
      });

      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Grace Hopper');

      await user.click(input);
      await user.keyboard('{Control>}a{/Control}a');

      expect(screen.queryByRole('option', { name: /Grace Hopper/ })).toBe(null);
      expect(screen.getAllByRole('option')).toHaveLength(2);
      onValueChange.mockClear();

      await rerender({
        items: makeItems(pageContainingSelection),
        filteredItems: pageContainingSelection,
        value: selectedEmployee.id,
        onValueChange,
        defaultOpen: true,
        withValue: true,
        richApi: true,
      });

      const visibleSelection = screen.getAllByRole('option', { name: /Grace Hopper/ });
      expect(visibleSelection).toHaveLength(1);
      expect(visibleSelection[0]).toHaveAttribute('aria-selected', 'true');

      await rerender({
        items: makeItems(firstPage),
        filteredItems: firstPage,
        value: selectedEmployee.id,
        onValueChange,
        defaultOpen: true,
        withValue: true,
        richApi: true,
      });

      expect(screen.queryByRole('option', { name: /Grace Hopper/ })).toBe(null);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('value')).toHaveTextContent('Grace Hopper');
    });

    it('falls back to the raw selected ID when API results are cleared', async () => {
      const user = userEvent.setup();
      render(CreateItemsHost, {
        mode: 'cleared-api',
        explicitItems: apiUsers,
      });

      const input = screen.getByRole('combobox');
      await user.click(screen.getByRole('option', { name: 'Carol' }));

      expect(input).toHaveValue('user-3');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('keeps nullish entries out of the accessors and out of filtered results', async () => {
      const user = userEvent.setup();
      const sourceItems = [null, users[0]] as unknown as User[];
      const getValue = vi.fn((u: User) => u.id);

      const items = Combobox.createItems(sourceItems, {
        getValue,
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items,
        filteredItems: [users[0]],
        defaultValue: 1,
        defaultOpen: true,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');

      await user.type(screen.getByTestId('input'), 'a');

      expect(screen.getAllByRole('option')).toHaveLength(1);
      expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
      expect(getValue.mock.calls.every(([item]) => item != null)).toBe(true);
    });

    it('treats a non-array items field as item data rather than as a group', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const records = [
        { id: 1, name: 'Alice', items: undefined },
        { id: 2, name: 'Bob', items: 3 },
      ];
      const recordItems = Combobox.createItems(records, {
        getValue: (record) => record.id,
        getLabel: (record) => record.name,
      });

      render(CreateItemsHost, {
        items: recordItems,
        defaultOpen: true,
        onValueChange,
      });

      expect(screen.getAllByRole('option')).toHaveLength(2);

      await user.click(screen.getByRole('option', { name: 'Bob' }));

      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
      expect(screen.getByTestId('input')).toHaveValue('Bob');
    });

    it('treats an array-valued items field as a group when its declared type is unknown', () => {
      interface BroadRecord {
        id: string;
        items: unknown;
      }

      const records: BroadRecord[] = [{ id: 'people', items: [users[0]] }];
      // @ts-expect-error A broad `items` field is rejected because its runtime value may be an array.
      const items = Combobox.createItems(records, {
        getValue: (u: User) => u.id,
        getLabel: (u: User) => u.name,
      });

      render(CreateItemsHost, {
        items,
        defaultValue: 1,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');
    });

    it('renders a sentinel item for the empty selection like any other item', () => {
      const withSentinel = [{ id: 'none', name: 'None' }, ...apiUsers];
      const items = Combobox.createItems(withSentinel, {
        getValue: (item) => item.id,
        getLabel: (item) => item.name,
      });

      render(CreateItemsHost, {
        items,
        defaultValue: 'none',
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('None');
    });

    it('resolves the label of an initially selected value', () => {
      render(CreateItemsHost, {
        items: userItems,
        defaultValue: 3,
      });

      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('Carol');
    });

    it('renders an empty list while the data is undefined and fills in once it loads', async () => {
      const makeItems = (data: User[] | undefined) =>
        Combobox.createItems(data, { getValue: getUserId, getLabel: getUserName });

      const { rerender } = render(CreateItemsHost, {
        items: makeItems(undefined),
        defaultOpen: true,
      });

      expect(screen.queryAllByRole('option')).toHaveLength(0);

      await rerender({ items: makeItems(users), defaultOpen: true });

      expect(screen.getAllByRole('option')).toHaveLength(3);
    });

    it('resolves and degrades the selected label as the data loads and shrinks', async () => {
      const makeItems = (data: User[] | undefined) =>
        Combobox.createItems(data, { getValue: getUserId, getLabel: getUserName });

      const { rerender } = render(CreateItemsHost, {
        items: makeItems(undefined),
        defaultValue: 3,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('3');

      await rerender({ items: makeItems(users), defaultValue: 3, withList: false });
      expect(screen.getByTestId('input')).toHaveValue('Carol');

      await rerender({ items: makeItems([users[0]!]), defaultValue: 3, withList: false });
      expect(screen.getByTestId('input')).toHaveValue('3');
    });

    it('highlights an initially selected derived value when opened', async () => {
      const user = userEvent.setup();
      render(CreateItemsHost, {
        items: userItems,
        defaultValue: 3,
        withPortal: true,
      });

      await user.click(screen.getByTestId('input'));

      const carol = await screen.findByRole('option', { name: 'Carol' });
      await waitFor(() => expect(carol).toHaveAttribute('data-highlighted'));
    });

    it('highlights an initially selected derived value on mount when inline', async () => {
      render(CreateItemsHost, {
        items: userItems,
        inline: true,
        open: true,
        defaultValue: 3,
      });

      const input = screen.getByTestId('input');
      const carol = screen.getByRole('option', { name: 'Carol' });

      await waitFor(() => expect(carol).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', carol.id);
    });

    it('renders the selected label via Combobox.Value', () => {
      render(CreateItemsHost, {
        items: userItems,
        defaultValue: 1,
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('value')).toHaveTextContent('Alice');
    });

    it('filters items by their derived labels', async () => {
      const user = userEvent.setup();
      render(CreateItemsHost, {
        items: userItems,
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'bo');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
    });

    it('keeps filtering on the collection label when itemToStringLabel is provided', async () => {
      const user = userEvent.setup();
      render(CreateItemsHost, {
        items: userItems,
        itemToStringLabel: (id: number) => `User ${id}`,
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'bo');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
    });

    it('falls back to itemToStringLabel only for values the collection cannot resolve', async () => {
      const labelCache = new Map([[99, 'Archived user']]);
      const itemToStringLabel = (id: number) => labelCache.get(id) ?? `User ${id}`;

      const { rerender } = render(CreateItemsHost, {
        items: userItems,
        value: 2,
        itemToStringLabel,
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Bob');
      expect(screen.getByTestId('value')).toHaveTextContent('Bob');

      await rerender({
        items: userItems,
        value: 99,
        itemToStringLabel,
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Archived user');
      expect(screen.getByTestId('value')).toHaveTextContent('Archived user');
    });

    it('uses the root locale for filtering', async () => {
      const user = userEvent.setup();
      const cities = ['Isparta', 'İzmir'];
      const items = Combobox.createItems(cities, {
        getValue: (city) => city,
        getLabel: (city) => city,
      });

      render(CreateItemsHost, {
        items,
        locale: 'tr',
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'i');

      expect(screen.queryByRole('option', { name: 'Isparta' })).toBe(null);
      expect(screen.getByRole('option', { name: 'İzmir' })).not.toBe(null);
    });

    it('updates a selected label when a stable accessor returns a new result', async () => {
      const user = userEvent.setup();
      let language: 'en' | 'es' = 'en';
      const items = Combobox.createItems(users, {
        getValue: getUserId,
        getLabel: (u) => (language === 'es' && u.id === 1 ? 'Alicia' : u.name),
      });

      const { rerender } = render(CreateItemsHost, {
        items,
        defaultValue: 1,
        locale: 'en',
        withValue: true,
        withTrigger: true,
        withPortal: true,
      });

      const input = screen.getByTestId('input');
      expect(input).toHaveValue('Alice');
      expect(screen.getByTestId('value')).toHaveTextContent('Alice');

      language = 'es';
      await rerender({
        items,
        defaultValue: 1,
        locale: 'es',
        withValue: true,
        withTrigger: true,
        withPortal: true,
      });

      expect(input).toHaveValue('Alicia');
      expect(screen.getByTestId('value')).toHaveTextContent('Alicia');

      await user.click(screen.getByRole('button', { name: 'Open' }));
      expect(await screen.findAllByRole('option')).toHaveLength(users.length);
    });

    it('resolves a value that only a custom comparer matches from the collection', () => {
      const items = Combobox.createItems(users, {
        getValue: (u) => u.name.toLowerCase(),
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items,
        filteredItems: [users[0]!],
        defaultValue: 'BOB',
        isItemEqualToValue: (item: string, val: string) =>
          item.toLowerCase() === val.toLowerCase(),
        defaultOpen: true,
      });

      expect(screen.getAllByRole('option')).toHaveLength(users.length);
      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByTestId('input')).toHaveValue('Bob');
    });

    it('passes source items to a custom root filter', async () => {
      const user = userEvent.setup();
      const filter = vi.fn((u: User) => u.id === 2);

      render(CreateItemsHost, {
        items: userItems,
        filter,
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'x');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
      expect(filter.mock.calls.every(([item]) => users.includes(item))).toBe(true);
      expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
    });

    it('labels a derived selection when useFilter receives its value', async () => {
      const user = userEvent.setup();
      const items = Combobox.createItems(users, {
        getValue: getUserId,
        getLabel: (u) => u.name.trim(),
      });

      render(CreateItemsHost, {
        items,
        useFilterValue: 2,
        defaultValue: 2,
        defaultOpen: true,
      });

      const input = screen.getByTestId('input');
      await user.clear(input);
      await user.type(input, 'ali');

      expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'Bob' })).toBe(null);
    });

    it('lets a custom root filter match source fields that are neither the value nor the label', async () => {
      const user = userEvent.setup();
      interface Contact {
        id: number;
        name: string;
        email: string;
      }

      const contacts: Contact[] = [
        { id: 1, name: 'Alice', email: 'alice@example.com' },
        { id: 2, name: 'Bob', email: 'bob@other.com' },
      ];
      const items = Combobox.createItems(contacts, {
        getValue: (c) => c.id,
        getLabel: (c) => c.name,
      });

      render(CreateItemsHost, {
        items,
        filter: (contact: Contact, query: string) => contact.email.includes(query),
        defaultOpen: true,
      });

      await user.type(screen.getByTestId('input'), 'other.com');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Bob' })).not.toBe(null);
    });

    it('labels a selected value that is not in the collection as itself', () => {
      const items = Combobox.createItems(users, {
        getValue: getUserId,
        getLabel: (u) => u.name.toUpperCase(),
      });

      render(CreateItemsHost, {
        items,
        defaultValue: 99,
        withList: false,
      });

      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('99');
    });

    it('uses the default label fallback outside the collection', () => {
      const items = Combobox.createItems<User, number | string>(users, {
        getValue: getUserId,
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items,
        defaultValue: 'New tag',
        withList: false,
      });

      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('New tag');
    });

    it('uses derived labels for closed trigger typeahead', async () => {
      const user = userEvent.setup();
      const items = Combobox.createItems(users, {
        getValue: getUserId,
        getLabel: getTypeaheadLabel,
      });

      render(CreateItemsHost, {
        mode: 'trigger-typeahead',
        items,
      });

      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard('z');

      expect(trigger).toHaveTextContent('Zebra');
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('does not stringify null when no value is selected', () => {
      render(CreateItemsHost, {
        items: userItems,
        itemToStringLabel: (id: number) => `User ${id}`,
        withValue: true,
        withList: false,
      });

      const el = screen.getByTestId('value');
      expect(el.textContent).toBe('');
      expect(el.children).toHaveLength(0);
    });

    it('does not treat source value fields as derived selections', () => {
      const sourceItems = [{ id: 1, value: null, label: 'No discount' }];
      const items = Combobox.createItems(sourceItems, {
        getValue: (item) => item.id,
        getLabel: (item) => item.label,
      });

      render(CreateItemsHost, {
        mode: 'null-sentinel',
        items,
      });

      expect(screen.getByTestId('placeholder')).toHaveTextContent('Choose an option');
      const el = screen.getByTestId('value');
      expect(el.textContent).toBe('');
      expect(el.children).toHaveLength(0);
    });

    it('toggles derived values in multiple mode', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        multiple: true,
        onValueChange,
        defaultOpen: true,
      });

      await user.click(screen.getByRole('option', { name: 'Bob' }));
      expect(onValueChange.mock.lastCall?.[0]).toEqual([2]);
      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');

      await user.click(screen.getByRole('option', { name: 'Carol' }));
      expect(onValueChange.mock.lastCall?.[0]).toEqual([2, 3]);

      await user.click(screen.getByRole('option', { name: 'Bob' }));
      expect(onValueChange.mock.lastCall?.[0]).toEqual([3]);
      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'false');
    });

    it('serializes derived values in multiple mode', () => {
      render(CreateItemsHost, {
        items: userItems,
        multiple: true,
        name: 'users',
        defaultValue: [1, 2],
        withList: false,
      });

      expect(screen.getByDisplayValue('1')).toHaveAttribute('name', 'users');
      expect(screen.getByDisplayValue('2')).toHaveAttribute('name', 'users');
    });

    it('serializes a derived value in single mode', () => {
      render(CreateItemsHost, {
        items: userItems,
        name: 'user',
        defaultValue: 2,
        withList: false,
      });

      expect(screen.getByDisplayValue('2')).toHaveAttribute('name', 'user');
    });

    it('serializes the derived value with itemToStringValue', () => {
      render(CreateItemsHost, {
        items: userItems,
        name: 'user',
        defaultValue: 2,
        itemToStringValue: (id: number) => `user-${id}`,
        withList: false,
      });

      expect(screen.getByDisplayValue('user-2')).toHaveAttribute('name', 'user');
    });

    it.each([
      ['the serialized derived value', '2'],
      ['a derived label', 'Bob'],
    ])('matches browser autofill against %s', async (_, autofilledValue) => {
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        name: 'user',
        onValueChange,
        withList: false,
      });

      const hidden = screen
        .getAllByDisplayValue('')
        .find((el) => el.getAttribute('name') === 'user')!;
      await fireEvent.change(hidden, { target: { value: autofilledValue } });

      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
      expect(screen.getByTestId('input')).toHaveValue('Bob');
    });

    it('passes the derived value to the Combobox.Value render snippet', () => {
      const renderValue = vi.fn((itemValue: number | null) => String(itemValue));

      render(CreateItemsHost, {
        items: userItems,
        defaultValue: 2,
        withValue: true,
        withList: false,
        valueRenderFn: renderValue,
      });

      expect(renderValue).toHaveBeenCalledWith(2);
      expect(screen.getByTestId('value')).toHaveTextContent('2');
    });

    it('renders every selected label via Combobox.Value in multiple mode', () => {
      render(CreateItemsHost, {
        items: userItems,
        multiple: true,
        defaultValue: [1, 2],
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('value')).toHaveTextContent('Alice, Bob');
    });

    it('labels a selection that arrives together with its externally filtered item', async () => {
      const items = Combobox.createItems([] as ApiUser[], {
        getValue: (u: ApiUser) => u.id,
        getLabel: (u: ApiUser) => u.name,
      });

      const { rerender } = render(CreateItemsHost, {
        items,
        filteredItems: [],
        value: null,
        withValue: true,
        withList: false,
      });

      await rerender({
        items,
        filteredItems: [apiUsers[0]!],
        value: 'user-1',
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');
      expect(screen.getByTestId('value')).toHaveTextContent('Alice');
    });

    it('re-labels an unchanged selection when its item arrives in a later external window', async () => {
      const items = Combobox.createItems([] as ApiUser[], {
        getValue: (u: ApiUser) => u.id,
        getLabel: (u: ApiUser) => u.name,
      });

      const { rerender } = render(CreateItemsHost, {
        items,
        filteredItems: [],
        value: 'user-1',
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('user-1');

      await rerender({
        items,
        filteredItems: [apiUsers[0]!],
        value: 'user-1',
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');
    });

    it('labels a defaultValue whose item only exists in the externally filtered window', () => {
      const items = Combobox.createItems([] as ApiUser[], {
        getValue: (u: ApiUser) => u.id,
        getLabel: (u: ApiUser) => u.name,
      });

      render(CreateItemsHost, {
        items,
        filteredItems: apiUsers,
        defaultValue: 'user-1',
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');
    });

    it('uses the custom comparer to label a value from the externally filtered window', () => {
      const items = Combobox.createItems([users[0]!], {
        getValue: (u) => u.name.toLowerCase(),
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items,
        filteredItems: [users[1]!],
        defaultValue: 'BOB',
        isItemEqualToValue: (item: string, val: string) =>
          item.toLowerCase() === val.toLowerCase(),
        defaultOpen: true,
      });

      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByTestId('input')).toHaveValue('Bob');
    });

    it('keeps an external result visible when the selected item is absent from known data', () => {
      const items = Combobox.createItems([apiUsers[1]!], {
        getValue: (u: ApiUser) => u.id,
        getLabel: (u: ApiUser) => u.name,
      });

      render(CreateItemsHost, {
        items,
        filteredItems: [apiUsers[0]!],
        defaultValue: 'user-1',
        defaultOpen: true,
      });

      expect(screen.getByTestId('input')).toHaveValue('Alice');
      expect(screen.getByRole('option', { name: 'Alice' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'Bob' })).toBe(null);
    });

    it('projects externally filtered source items into the derived value domain', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        filteredItems: [users[2]!],
        defaultOpen: true,
        onValueChange,
      });

      expect(screen.getAllByRole('option')).toHaveLength(1);
      await user.click(screen.getByRole('option', { name: 'Carol' }));
      expect(onValueChange.mock.lastCall?.[0]).toBe(3);
    });

    it('degrades the label of an externally filtered item after its window is gone', async () => {
      const user = userEvent.setup();
      const externalUser = { id: 99, name: 'External user' };
      const items = Combobox.createItems(users.slice(0, 1), {
        getValue: getUserId,
        getLabel: getUserName,
      });

      const { rerender } = render(CreateItemsHost, {
        items,
        filteredItems: [externalUser],
        defaultOpen: true,
      });

      await user.click(screen.getByRole('option', { name: 'External user' }));
      expect(screen.getByTestId('input')).toHaveValue('External user');

      await rerender({
        items,
        filteredItems: [],
        defaultOpen: true,
      });

      expect(screen.getByTestId('input')).toHaveValue('99');
    });

    it('relabels a borrowed value when a later window carries a fresher item', async () => {
      const items = Combobox.createItems(users.slice(0, 1), {
        getValue: getUserId,
        getLabel: getUserName,
      });

      const { rerender } = render(CreateItemsHost, {
        items,
        filteredItems: [{ id: 99, name: 'Ann' }],
        value: 99,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Ann');

      await rerender({
        items,
        filteredItems: [{ id: 99, name: 'Anna' }],
        value: 99,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Anna');
    });

    it('resolves each root against its own external window when the collection is shared', async () => {
      const { rerender } = render(CreateItemsHost, {
        mode: 'shared-roots',
        sharedItems: sharedPersonItems,
        resultsA: [{ id: 'user-1', name: 'Alice' }],
      });

      expect(screen.getByTestId('input-a')).toHaveValue('Alice');
      expect(screen.getByTestId('input-b')).toHaveValue('Alicia');

      await rerender({
        mode: 'shared-roots',
        sharedItems: sharedPersonItems,
        resultsA: [],
      });

      expect(screen.getByTestId('input-a')).toHaveValue('user-1');
      expect(screen.getByTestId('input-b')).toHaveValue('Alicia');
    });

    it('labels multiple selected values from the current external window', async () => {
      const { rerender } = render(CreateItemsHost, {
        multiple: true,
        items: sharedPersonItems,
        filteredItems: [
          { id: 'user-1', name: 'Alice' },
          { id: 'user-2', name: 'Bob' },
        ],
        value: ['user-1', 'user-2'],
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('value')).toHaveTextContent('Alice, Bob');

      await rerender({
        multiple: true,
        items: sharedPersonItems,
        filteredItems: [{ id: 'user-2', name: 'Bob' }],
        value: ['user-1', 'user-2'],
        withValue: true,
        withList: false,
      });

      expect(screen.getByTestId('value')).toHaveTextContent('user-1, Bob');
    });

    it('resolves a server-rendered defaultValue label from the external window', async () => {
      const { ssrHtml, cleanup } = await renderAndHydrate({
        component: CreateItemsHost,
        props: {
          items: sharedPersonItems,
          filteredItems: [{ id: 'user-1', name: 'Alice' }],
          defaultValue: 'user-1',
          withList: false,
        },
      });

      try {
        const container = document.createElement('div');
        container.innerHTML = ssrHtml;
        const input = container.querySelector('[data-testid="input"]') as HTMLInputElement;
        expect(input.getAttribute('value')).toBe('Alice');
      } finally {
        cleanup();
      }
    });

    it('opens a reordered external list at the selected value in rendered-list coordinates', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        filteredItems: [users[2]!, users[0]!],
        multiple: true,
        defaultValue: [1],
        onItemHighlighted,
        withPortal: true,
      });

      await user.click(screen.getByRole('combobox'));

      const alice = await screen.findByRole('option', { name: 'Alice' });
      const carol = screen.getByRole('option', { name: 'Carol' });
      await waitFor(() => expect(alice).toHaveAttribute('data-highlighted'));
      expect(carol).not.toHaveAttribute('data-highlighted');
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe(1);
    });

    it('resolves virtualized collection items to their derived value', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        virtualized: true,
        defaultOpen: true,
        onValueChange,
      });

      await user.click(screen.getByRole('option', { name: 'Bob' }));
      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
    });

    it.each([
      { derivedValue: 0, label: 'Zero' },
      { derivedValue: '', label: 'Empty string' },
      { derivedValue: false, label: 'False' },
      { derivedValue: 10n, label: 'Bigint' },
    ] as const)('resolves $label as a primitive selection', ({ derivedValue, label }) => {
      const sourceItems = [{ value: derivedValue, label }];
      const items = Combobox.createItems(sourceItems, {
        getValue: (item) => item.value,
        getLabel: (item) => item.label,
      });

      render(CreateItemsHost, {
        mode: 'primitives',
        items,
        defaultValue: derivedValue,
        name: 'choice',
      });

      expect(screen.getByTestId('input')).toHaveValue(label);
      expect(screen.getByTestId('value')).toHaveTextContent(label);
      expect(screen.getByRole('option', { name: label })).toHaveAttribute('aria-selected', 'true');
      expect(document.querySelector('input[name="choice"]')).toHaveValue(String(derivedValue));
    });

    it('resolves a duplicated derived value to the same label regardless of lookup order', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const duplicated = [
        { id: 1, name: 'First' },
        { id: 2, name: 'Bob' },
        { id: 1, name: 'Clone' },
        { id: 2, name: 'Copy' },
      ];
      const items = Combobox.createItems(duplicated, {
        getValue: getUserId,
        getLabel: getUserName,
      });

      try {
        const { rerender } = render(CreateItemsHost, {
          items,
          value: 99,
          withList: false,
        });
        await rerender({ items, value: 1, withList: false });

        expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('First');
        expect(consoleErrorSpy.mock.calls).toEqual(
          expect.arrayContaining([
            [expect.stringContaining('Two items passed to createItems() derived the value 1')],
            [expect.stringContaining('Two items passed to createItems() derived the value 2')],
          ]),
        );
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('selects the derived value with the keyboard', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        onValueChange,
      });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(onValueChange.mock.lastCall?.[0]).toBe(1);
    });

    it('resolves externally virtualized item indexes and callbacks in the derived value domain', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onItemHighlighted = vi.fn();

      render(CreateItemsHost, {
        mode: 'virtualized-external',
        items: userItems,
        onValueChange,
        onItemHighlighted,
      });

      await user.type(screen.getByTestId('input'), 'bo');
      await user.keyboard('{ArrowDown}');
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe(2);

      await user.keyboard('{Enter}');
      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
    });

    it('uses explicit item values in the derived value domain', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(CreateItemsHost, {
        items: userItems,
        defaultOpen: true,
        onValueChange,
        explicitItems: users,
      });

      await user.click(screen.getByRole('option', { name: 'Bob' }));
      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
    });

    it('stops filtering when the limit is reached', async () => {
      const user = userEvent.setup();
      const manyUsers = Array.from({ length: 100 }, (_, id) => ({ id, name: `Alice ${id}` }));
      const filter = vi.fn((u: User) => u.id >= 0);
      const items = Combobox.createItems(manyUsers, {
        getValue: getUserId,
        getLabel: getUserName,
      });

      render(CreateItemsHost, {
        items,
        filter,
        limit: 2,
        defaultOpen: true,
      });

      filter.mockClear();
      await user.type(screen.getByTestId('input'), 'a');

      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([0, 1]));
    });
  });

  describe('lazy normalization', () => {
    it('does not call the accessors when creating a flat collection', () => {
      const getValue = vi.fn(getUserId);
      const getLabel = vi.fn(getUserName);

      Combobox.createItems(users, { getValue, getLabel });

      expect(getValue).not.toHaveBeenCalled();
      expect(getLabel).not.toHaveBeenCalled();
    });

    it('does not call the accessors when creating a grouped collection', () => {
      const getValue = vi.fn(getUserId);
      const getLabel = vi.fn(getUserName);

      const groups = [{ value: 'Team', items: users }];
      Combobox.createItems(groups, { getValue, getLabel });

      expect(getValue).not.toHaveBeenCalled();
      expect(getLabel).not.toHaveBeenCalled();
    });

    it('only projects the leaf items of the data', async () => {
      const user = userEvent.setup();
      const getValue = vi.fn(getUserId);
      const getLabel = vi.fn(getUserName);
      const collection = Combobox.createItems(users, { getValue, getLabel });

      render(CreateItemsHost, {
        items: collection,
        defaultValue: 3,
        defaultOpen: true,
      });

      expect(screen.getByTestId('input')).toHaveValue('Carol');
      expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));

      await user.clear(screen.getByTestId('input'));
      await user.type(screen.getByTestId('input'), 'car');

      expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(new Set(getValue.mock.calls.map(([item]) => item))).toEqual(new Set(users));
    });

    it('resolves labels only for the values that need them', () => {
      const getValue = vi.fn(getUserId);
      const getLabel = vi.fn(getUserName);
      const collection = Combobox.createItems(users, { getValue, getLabel });

      render(CreateItemsHost, {
        items: collection,
        defaultValue: 3,
        withList: false,
      });

      expect(screen.getByTestId('input')).toHaveValue('Carol');
      expect(new Set(getLabel.mock.calls.map(([item]) => item))).toEqual(new Set([users[2]]));
    });
  });

  describe('grouped items', () => {
    interface Team {
      value: string;
      items: User[];
    }

    const teams: Team[] = [
      { value: 'Engineering', items: [users[0]!, users[1]!] },
      { value: 'Design', items: [users[2]!] },
    ];

    function renderGrouped(props: Record<string, any> = {}) {
      const items =
        props.items ??
        Combobox.createItems(teams, {
          getValue: getUserId,
          getLabel: getUserName,
        });
      return render(CreateItemsHost, { mode: 'grouped', ...props, items });
    }

    it('uses the derived value for selection and resolves the label while closed', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      renderGrouped({ defaultOpen: true, onValueChange });

      await user.click(screen.getByRole('option', { name: 'Bob' }));

      expect(onValueChange.mock.lastCall?.[0]).toBe(2);
      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('Bob');
    });

    it('resolves the label of an initially selected value', () => {
      renderGrouped({ defaultValue: 3 });
      expect((screen.getByTestId('input') as HTMLInputElement).value).toBe('Carol');
    });

    it('filters items by their derived labels and drops empty groups', async () => {
      const user = userEvent.setup();
      renderGrouped({ defaultOpen: true });

      await user.type(screen.getByTestId('input'), 'car');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
      expect(screen.queryByText('Engineering')).toBe(null);
      expect(screen.getByText('Design')).not.toBe(null);
    });

    it('passes leaf source items to a custom root filter', async () => {
      const user = userEvent.setup();
      const filter = vi.fn((u: User) => u.id === 3);

      renderGrouped({ defaultOpen: true, filter });

      await user.type(screen.getByTestId('input'), 'x');

      expect(screen.queryByRole('option', { name: 'Alice' })).toBe(null);
      expect(screen.getByRole('option', { name: 'Carol' })).not.toBe(null);
      expect(filter.mock.calls.every(([item]) => 'name' in item)).toBe(true);
      expect(new Set(filter.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
    });

    it('applies the limit across groups and drops the emptied ones', () => {
      renderGrouped({ defaultOpen: true, limit: 1 });

      expect(screen.getAllByRole('option')).toHaveLength(1);
      expect(screen.getByText('Engineering')).not.toBe(null);
      expect(screen.queryByText('Design')).toBe(null);
    });

    it('projects externally filtered grouped source items into the derived value domain', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      renderGrouped({
        defaultOpen: true,
        filteredItems: [{ value: 'Design', items: [users[2]!] }],
        onValueChange,
      });

      expect(screen.getAllByRole('option')).toHaveLength(1);
      await user.click(screen.getByRole('option', { name: 'Carol' }));
      expect(onValueChange.mock.lastCall?.[0]).toBe(3);
    });

    it('resets an emptied external result when reopening a grouped selection', async () => {
      const user = userEvent.setup();
      const items = Combobox.createItems(teams, {
        getValue: getUserId,
        getLabel: getUserName,
      });
      const { rerender } = renderGrouped({
        items,
        defaultValue: 3,
        filteredItems: [{ value: 'Design', items: [users[2]!] }],
      });

      expect(screen.getByTestId('input')).toHaveValue('Carol');

      await rerender({ mode: 'grouped', items, defaultValue: 3, filteredItems: [] });
      await user.click(screen.getByTestId('input'));

      expect(await screen.findAllByRole('option')).toHaveLength(3);
      expect(screen.getByRole('option', { name: 'Carol' })).toHaveAttribute('aria-selected', 'true');
    });

    it('resets an initially empty external result when opening a grouped selection', async () => {
      const user = userEvent.setup();
      renderGrouped({ defaultValue: 3, filteredItems: [] });

      expect(screen.getByTestId('input')).toHaveValue('Carol');

      await user.click(screen.getByTestId('input'));

      expect(await screen.findAllByRole('option')).toHaveLength(3);
      expect(screen.getByRole('option', { name: 'Carol' })).toHaveAttribute('aria-selected', 'true');
    });

    it('only applies accessors to group items', async () => {
      const user = userEvent.setup();
      const getValue = vi.fn((u: User) => u.id);
      const getLabel = vi.fn((u: User) => u.name);
      const items = Combobox.createItems(teams, { getValue, getLabel });

      renderGrouped({ items, defaultOpen: true });

      await user.type(screen.getByRole('combobox'), 'a');
      await user.click(screen.getByRole('option', { name: 'Carol' }));

      expect(new Set(getValue.mock.calls.map(([item]) => item.id))).toEqual(new Set([1, 2, 3]));
      expect(new Set(getLabel.mock.calls.map(([item]) => item.name))).toEqual(
        new Set(['Alice', 'Bob', 'Carol']),
      );
    });
  });
});
