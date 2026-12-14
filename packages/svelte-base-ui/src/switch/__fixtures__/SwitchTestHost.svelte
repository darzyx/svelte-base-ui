<script lang="ts">
  import { untrack } from 'svelte';
  import { Switch, type SwitchRootProps } from '../index.js';

  export interface SwitchTestHostProps extends SwitchRootProps {
    labelMode?: 'none' | 'wrapping' | 'explicit' | 'native-button-label';
    withThumb?: boolean;
    withParentClick?: () => void;
    bindChecked?: boolean | undefined;
    onBoundChange?: (val: boolean | undefined) => void;
    useBind?: boolean;
    useFunctionBindingLock?: boolean;
    onInputRef?: (el: HTMLInputElement | null) => void;
  }

  let {
    labelMode = 'none',
    withThumb = true,
    withParentClick,
    bindChecked,
    onBoundChange,
    useBind = false,
    useFunctionBindingLock = false,
    onInputRef,
    ...switchProps
  }: SwitchTestHostProps = $props();

  let internalBound = $state<boolean | undefined>(untrack(() => bindChecked));
  let lockedValue = $state<boolean>(false);
  let capturedInputRef = $state<HTMLInputElement | null | undefined>(undefined);

  $effect(() => {
    onBoundChange?.(internalBound);
  });

  $effect(() => {
    onInputRef?.(capturedInputRef ?? null);
  });
</script>

{#snippet nativeBtnRender(props: Record<string, any>)}
  <button {...props}>
    {#if withThumb}
      <Switch.Thumb data-testid="thumb" />
    {/if}
  </button>
{/snippet}

{#snippet switchBody()}
  {#if useFunctionBindingLock}
    <Switch.Root
      bind:checked={() => lockedValue, () => {}}
      bind:inputRef={capturedInputRef}
      {...switchProps}
    >
      {#if withThumb}
        <Switch.Thumb data-testid="thumb" />
      {/if}
    </Switch.Root>
  {:else if useBind}
    <Switch.Root
      bind:checked={internalBound}
      bind:inputRef={capturedInputRef}
      {...switchProps}
    >
      {#if withThumb}
        <Switch.Thumb data-testid="thumb" />
      {/if}
    </Switch.Root>
  {:else if labelMode === 'native-button-label'}
    <Switch.Root
      nativeButton={true}
      render={nativeBtnRender}
      bind:inputRef={capturedInputRef}
      {...switchProps}
    />
  {:else}
    <Switch.Root bind:inputRef={capturedInputRef} {...switchProps}>
      {#if withThumb}
        <Switch.Thumb data-testid="thumb" />
      {/if}
    </Switch.Root>
  {/if}
{/snippet}

{#if labelMode === 'wrapping'}
  <label data-testid="label">
    {@render switchBody()}
    Toggle
  </label>
{:else if labelMode === 'explicit' || labelMode === 'native-button-label'}
  <div>
    <label data-testid="label" for={switchProps.id ?? 'my-switch'}>Toggle</label>
    {@render switchBody()}
  </div>
{:else if withParentClick}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={withParentClick}>
    {@render switchBody()}
  </div>
{:else}
  {@render switchBody()}
{/if}
