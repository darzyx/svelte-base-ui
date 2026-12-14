<script lang="ts">
  import { Combobox } from '../../combobox/index.js';
  import { Dialog } from '../../dialog/index.js';
  import { Menu } from '../../menu/index.js';
  import { Select } from '../../select/index.js';

  export type PopupListKind = 'menu' | 'select' | 'combobox';

  let {
    kind,
    items = Array.from({ length: 12 }, (_, i) => `Item ${i}`),
    disabledItems = [],
    rootProps = {},
    inForm = false,
    inDialog = false,
    onFormSubmit,
    onItemClick,
    onOutsideClick,
  }: {
    kind: PopupListKind;
    items?: string[];
    disabledItems?: string[];
    rootProps?: Record<string, any>;
    inForm?: boolean;
    inDialog?: boolean;
    onFormSubmit?: () => void;
    onItemClick?: (label: string) => void;
    onOutsideClick?: () => void;
  } = $props();

  const disabledSet = $derived(new Set(disabledItems));
</script>

{#snippet listWidget()}
  <button type="button" data-testid="before">Before</button>

  {#if kind === 'menu'}
    <Menu.Root {...rootProps}>
      <Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <Menu.Popup
            data-testid="popup"
            data-scroller=""
            style="height: 100px; max-height: none; overflow-y: auto; padding: 0;"
          >
            {#each items as label (label)}
              <Menu.Item
                disabled={disabledSet.has(label)}
                style="height: 30px; box-sizing: border-box; margin: 0;"
                onclick={() => onItemClick?.(label)}
              >
                {label}
              </Menu.Item>
            {/each}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  {:else if kind === 'select'}
    <Select.Root {...rootProps}>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={false}>
          <Select.Popup
            data-testid="popup"
            data-scroller=""
            style="height: 100px; max-height: none; overflow-y: auto; padding: 0;"
          >
            {#each items as label (label)}
              <Select.Item
                value={label}
                disabled={disabledSet.has(label)}
                style="height: 30px; box-sizing: border-box; margin: 0;"
                onclick={() => onItemClick?.(label)}
              >
                <Select.ItemText>{label}</Select.ItemText>
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  {:else if kind === 'combobox'}
    <Combobox.Root {items} {...rootProps}>
      <Combobox.Input data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup data-testid="popup">
            <Combobox.List
              data-testid="scroller"
              data-scroller=""
              style="height: 100px; max-height: none; overflow-y: auto; padding: 0;"
            >
              {#snippet item(val)}
                <Combobox.Item
                  value={val}
                  disabled={disabledSet.has(val)}
                  style="height: 30px; box-sizing: border-box; margin: 0;"
                  onclick={() => onItemClick?.(val)}
                >
                  {val}
                </Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  {/if}

  <button type="button" data-testid="after" onclick={() => onOutsideClick?.()}>After</button>
{/snippet}

{#if inDialog}
  <Dialog.Root defaultOpen>
    <Dialog.Portal>
      <Dialog.Popup data-testid="dialog">
        {@render listWidget()}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if inForm}
  <form
    onsubmit={(e) => {
      e.preventDefault();
      onFormSubmit?.();
    }}
  >
    {@render listWidget()}
    <button type="submit">Submit</button>
  </form>
{:else}
  <div>{@render listWidget()}</div>
{/if}
