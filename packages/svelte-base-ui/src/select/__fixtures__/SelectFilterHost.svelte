<script lang="ts">
  import { Select } from '../index.js';
  import { Dialog } from '../../dialog/index.js';
  import { Field } from '../../field/index.js';
  import type {
    SelectFilterProviderProps,
    SelectPositionerProps,
    SelectRootProps,
  } from '../types.js';

  export interface CountryItem {
    value: string;
    label: string;
  }

  export const DEFAULT_COUNTRIES: CountryItem[] = [
    { value: 'au', label: 'Australia' },
    { value: 'fr', label: 'France' },
    { value: 'de', label: 'Germany' },
    { value: 'jp', label: 'Japan' },
  ];

  let {
    scenario = 'basic',
    root = {},
    provider = {},
    positioner = {},
    items = DEFAULT_COUNTRIES,
    popupAriaLabel,
    listAriaLabel,
    onSubmit,
    onInputFocus,
    onAlphaClick,
    initialOpen = false,
    controlledOpenProp = undefined as boolean | undefined,
    controlledQuery = 'jap',
  }: {
    scenario?:
      | 'basic'
      | 'function-class-scroll-arrow'
      | 'explicit-trigger-label'
      | 'plain-select'
      | 'nested-plain-select'
      | 'item-label'
      | 'groups'
      | 'inside-dialog'
      | 'null-item'
      | 'controlled-open-enter'
      | 'disabled-options'
      | 'tab-after'
      | 'forms-serialize'
      | 'inside-field'
      | 'controlled-query-persist'
      | 'form-no-submit'
      | 'popup-render-label'
      | 'list-render-label'
      | 'controlled-open-reset'
      | 'bindable-query'
      | 'external-filter-exit'
      | 'scroll-into-view'
      | 'scroll-arrows-hide'
      | 'screen-reader-press';
    root?: Partial<SelectRootProps<any, any>>;
    provider?: Partial<SelectFilterProviderProps>;
    positioner?: Partial<SelectPositionerProps>;
    items?: CountryItem[];
    popupAriaLabel?: string;
    listAriaLabel?: string;
    onSubmit?: () => void;
    onInputFocus?: () => void;
    onAlphaClick?: () => void;
    initialOpen?: boolean;
    controlledOpenProp?: boolean | undefined;
    controlledQuery?: string;
  } = $props();

  let localOpen = $state(false);
  $effect.pre(() => {
    localOpen = initialOpen;
  });

  let persistedQuery = $state('jap');
  $effect.pre(() => {
    persistedQuery = controlledQuery;
  });

  let bindableQuery = $state('');
  let formEl = $state<HTMLFormElement | null>(null);

  let extQuery = $state('');
  const extResults = $derived(
    DEFAULT_COUNTRIES.filter((c) => c.value.includes(extQuery)),
  );

  const manyCountries = Array.from({ length: 60 }, (_, index) => ({
    value: `c${index}`,
    label: `Country ${index}`,
  }));

  const formCountryItems = [
    { country: 'Canada', code: 'CA' },
    { country: 'Australia', code: 'AU' },
  ];
</script>

{#if scenario === 'basic'}
  <Select.FilterProvider {...provider}>
    <Select.Root {items} {...root}>
      <Select.Label>Country</Select.Label>
      <Select.Trigger data-testid="trigger">
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner {...positioner}>
          <Select.Popup data-testid="popup" aria-label={popupAriaLabel}>
            <Select.Input aria-label="Filter countries" onfocus={onInputFocus} />
            <Select.Clear aria-label="Clear filter" />
            <Select.Empty>No matches</Select.Empty>
            <Select.List data-testid="list" aria-label={listAriaLabel}>
              {#each items as country (country.value)}
                <Select.Item
                  value={country.value}
                  onclick={country.value === 'au' ? onAlphaClick : undefined}
                >
                  <Select.ItemText>{country.label}</Select.ItemText>
                </Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'function-class-scroll-arrow'}
  <Select.FilterProvider>
    <Select.Root defaultOpen>
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.ScrollUpArrow />
            <Select.Input aria-label="Filter" />
            <Select.List class={() => 'list-class'}>
              <Select.Item value="a">a</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'explicit-trigger-label'}
  <Select.FilterProvider>
    <Select.Root defaultValue="jp" {items}>
      <Select.Trigger data-testid="trigger" aria-label="Destination">
        <Select.Value />
      </Select.Trigger>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'plain-select'}
  <Select.Root defaultOpen>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.List>
            <Select.Item value="a">a</Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if scenario === 'nested-plain-select'}
  <Select.FilterProvider>
    <Select.Root defaultOpen>
      <Select.Trigger>Country</Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.Root defaultOpen>
              <Select.Trigger data-testid="nested-trigger">Sort</Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup data-testid="nested-popup">
                    <Select.List>
                      <Select.Item value="name">Name</Select.Item>
                    </Select.List>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
            <Select.List>
              <Select.Item value="fr">France</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'item-label'}
  <Select.FilterProvider>
    <Select.Root defaultOpen>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              <Select.Item value="de" label="Deutschland">Germany</Select.Item>
              <Select.Item value="fr">France</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'groups'}
  <Select.FilterProvider>
    <Select.Root defaultOpen>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              <Select.Group data-testid="europe">
                <Select.GroupLabel>Europe</Select.GroupLabel>
                <Select.Item value="fr">France</Select.Item>
              </Select.Group>
              <Select.Group data-testid="asia">
                <Select.GroupLabel>Asia</Select.GroupLabel>
                <Select.Item value="jp">Japan</Select.Item>
              </Select.Group>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'inside-dialog'}
  <Dialog.Root defaultOpen>
    <Dialog.Portal>
      <Dialog.Popup data-testid="dialog">
        <Select.FilterProvider>
          <Select.Root {items}>
            <Select.Label>Country</Select.Label>
            <Select.Trigger data-testid="trigger">
              <Select.Value data-testid="value" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup data-testid="popup">
                  <Select.Input aria-label="Filter countries" />
                  <Select.List>
                    {#each items as country (country.value)}
                      <Select.Item value={country.value}>{country.label}</Select.Item>
                    {/each}
                  </Select.List>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </Select.FilterProvider>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'null-item'}
  <Select.FilterProvider>
    <Select.Root defaultOpen multiple>
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter items" />
            <Select.List>
              <Select.Item value="a">Alpha</Select.Item>
              <Select.Item value={null}>Nothing</Select.Item>
              <Select.Item value="b">Beta</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'controlled-open-enter'}
  <button type="button" onclick={() => (localOpen = true)}>Open externally</button>
  <Select.FilterProvider autoHighlight="always">
    <Select.Root
      {items}
      open={localOpen}
      onOpenChange={(next) => {
        localOpen = next;
      }}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.List>
              {#each items as country (country.value)}
                <Select.Item value={country.value}>
                  <Select.ItemText>{country.label}</Select.ItemText>
                </Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'disabled-options'}
  <Select.FilterProvider>
    <Select.Root defaultOpen onValueChange={root.onValueChange}>
      <Select.Trigger />
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              <Select.Item value="a" disabled>Apple</Select.Item>
              <Select.Item value="b">Banana</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'tab-after'}
  <div>
    <Select.FilterProvider defaultValue="a" {...provider}>
      <Select.Root {items} {...root}>
        <Select.Trigger data-testid="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Input aria-label="Filter countries" />
              <Select.List>
                {#each items as country (country.value)}
                  <Select.Item value={country.value}>{country.label}</Select.Item>
                {/each}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Select.FilterProvider>
    <input data-testid="after" />
  </div>
{:else if scenario === 'forms-serialize'}
  <Select.FilterProvider>
    <Select.Root
      name="country"
      defaultOpen
      defaultValue={formCountryItems[0]}
      itemToStringLabel={(item) => item.country}
      itemToStringValue={(item) => item.code}
    >
      <Select.Trigger>
        <Select.Value data-testid="value" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              {#each formCountryItems as item (item.code)}
                <Select.Item value={item}>{item.country}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'inside-field'}
  <Field.Root>
    <Field.Label>Region</Field.Label>
    <Select.FilterProvider>
      <Select.Root defaultOpen>
        <Select.Trigger>
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Input aria-label="Filter" />
              <Select.List>
                <Select.Item value="eu">Europe</Select.Item>
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Select.FilterProvider>
  </Field.Root>
{:else if scenario === 'controlled-query-persist'}
  <Select.FilterProvider
    bind:value={() => persistedQuery, () => {}}
    onValueChange={(nextQuery, details) => {
      if (details.reason !== 'popup-close') {
        persistedQuery = nextQuery;
      }
    }}
  >
    <Select.Root {items}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.List>
              {#each items as country (country.value)}
                <Select.Item value={country.value}>{country.label}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'form-no-submit'}
  <form
    bind:this={formEl}
    onsubmit={(event) => {
      event.preventDefault();
      onSubmit?.();
    }}
  >
    {#if formEl}
      <Select.FilterProvider>
        <Select.Root {items}>
          <Select.Trigger data-testid="trigger">
            <Select.Value />
          </Select.Trigger>
          <Select.Portal container={formEl}>
            <Select.Positioner>
              <Select.Popup>
                <Select.Input aria-label="Filter countries" />
                <Select.List>
                  {#each items as country (country.value)}
                    <Select.Item value={country.value}>{country.label}</Select.Item>
                  {/each}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Select.FilterProvider>
    {/if}
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'popup-render-label'}
  <Select.FilterProvider>
    <Select.Root {items}>
      <Select.Label>Country</Select.Label>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {#snippet render(props)}
              <div {...props} aria-label="Explicit">
                <Select.Input aria-label="Filter" />
                <Select.List>
                  <Select.Item value="au">Australia</Select.Item>
                </Select.List>
              </div>
            {/snippet}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'list-render-label'}
  <Select.FilterProvider>
    <Select.Root {items}>
      <Select.Label>Country</Select.Label>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              {#snippet render(props)}
                <div {...props} aria-label="Explicit">
                  <Select.Item value="au">Australia</Select.Item>
                </div>
              {/snippet}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'controlled-open-reset'}
  <Select.FilterProvider>
    <Select.Root
      {items}
      bind:open={() => controlledOpenProp ?? localOpen, () => {}}
      onOpenChange={(next) => {
        localOpen = next;
      }}
    >
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.List>
              <Select.Item value="au">Australia</Select.Item>
              <Select.Item value="fr">France</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'bindable-query'}
  <output data-testid="bound-query">{bindableQuery}</output>
  <Select.FilterProvider bind:value={bindableQuery}>
    <Select.Root {items} defaultOpen modal={false}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.Clear aria-label="Clear filter" />
            <button type="button" onclick={() => (bindableQuery = 'ger')}>Set query</button>
            <Select.List>
              {#each items as country (country.value)}
                <Select.Item value={country.value}>{country.label}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'external-filter-exit'}
  <Select.FilterProvider
    filter={null}
    value={extQuery}
    onValueChange={(nextQuery, details) => {
      provider.onValueChange?.(nextQuery, details);
      extQuery = nextQuery;
    }}
  >
    <Select.Root items={extResults}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.List>
              {#each extResults as country (country.value)}
                <Select.Item value={country.value}>{country.label}</Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'scroll-into-view'}
  <Select.FilterProvider>
    <Select.Root items={manyCountries} defaultValue="c50">
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter countries" />
            <Select.List data-testid="list" style={{ maxHeight: '100px', overflow: 'auto' }}>
              {#each manyCountries as country (country.value)}
                <Select.Item value={country.value} style={{ height: '20px' }}>
                  <Select.ItemText>{country.label}</Select.ItemText>
                </Select.Item>
              {/each}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'scroll-arrows-hide'}
  <Select.FilterProvider>
    <Select.Root defaultOpen>
      <Select.Trigger>
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Input aria-label="Filter" />
            <Select.ScrollUpArrow data-testid="up" />
            <Select.List style={{ maxHeight: '40px', overflowY: 'auto' }}>
              {#each DEFAULT_COUNTRIES as country (country.value)}
                <Select.Item value={country.value} style={{ height: '30px' }}>
                  {country.label}
                </Select.Item>
              {/each}
            </Select.List>
            <Select.ScrollDownArrow data-testid="down" />
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{:else if scenario === 'screen-reader-press'}
  <Select.FilterProvider>
    <Select.Root onValueChange={root.onValueChange}>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Country" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup">
            <Select.Input aria-label="Filter countries" />
            <Select.List>
              <Select.Item value="au">Australia</Select.Item>
              <Select.Item value="fr">France</Select.Item>
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </Select.FilterProvider>
{/if}
