<script lang="ts">
  import { Button } from '../index.js';
  import { mergeProps } from '../../merge-props/index.js';

  interface Props {
    scenario:
      | 'custom-link'
      | 'custom-span-bubble'
      | 'custom-span-modifier'
      | 'native-disabled'
      | 'custom-disabled'
      | 'native-focusable-disabled'
      | 'native-focusable-disabled-hover'
      | 'becomes-disabled'
      | 'custom-focusable-disabled';
    onclick?: (event: MouseEvent) => void;
    onRenderClick?: (event: MouseEvent) => void;
    onCaptureClick?: (event: MouseEvent) => void;
    onAncestorClick?: (event: MouseEvent) => void;
    onmousedown?: (event: MouseEvent) => void;
    onpointerdown?: (event: PointerEvent) => void;
    onkeydown?: (event: KeyboardEvent) => void;
    onmousemove?: (event: MouseEvent) => void;
  }

  let {
    scenario,
    onclick,
    onRenderClick,
    onCaptureClick,
    onAncestorClick,
    onmousedown,
    onpointerdown,
    onkeydown,
    onmousemove,
  }: Props = $props();

  let becomingDisabled = $state(false);
</script>

{#if scenario === 'custom-link'}
  <Button nativeButton={false} {onclick}>
    {#snippet render(props)}
      <a href="#target" {...props}>Go</a>
    {/snippet}
  </Button>
{:else if scenario === 'custom-span-bubble'}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={onAncestorClick}>
    <Button nativeButton={false} {onclick}>
      {#snippet render(props)}
        <span
          {...mergeProps(props, {
            onclick: onRenderClick,
            onclickcapture: onCaptureClick,
          })}
        >
          Save
        </span>
      {/snippet}
    </Button>
  </div>
{:else if scenario === 'custom-span-modifier'}
  <Button nativeButton={false} {onclick}>
    {#snippet render(props)}
      <span {...props}>Save</span>
    {/snippet}
  </Button>
{:else if scenario === 'native-disabled'}
  <Button disabled {onclick} {onmousedown} {onpointerdown} {onkeydown} />
{:else if scenario === 'custom-disabled'}
  <Button disabled nativeButton={false} {onclick} {onmousedown} {onpointerdown} {onkeydown}>
    {#snippet render(props)}
      <span {...props}>Disabled</span>
    {/snippet}
  </Button>
{:else if scenario === 'native-focusable-disabled'}
  <Button disabled focusableWhenDisabled {onclick} {onmousedown} {onpointerdown} {onkeydown} />
{:else if scenario === 'native-focusable-disabled-hover'}
  <Button
    disabled
    focusableWhenDisabled
    {onclick}
    {onmousemove}
    style="width: 100px; height: 40px;"
  >
    Hover me
  </Button>
{:else if scenario === 'becomes-disabled'}
  <Button
    disabled={becomingDisabled}
    focusableWhenDisabled
    onclick={(event) => {
      onclick?.(event);
      becomingDisabled = true;
    }}
  >
    Save
  </Button>
{:else if scenario === 'custom-focusable-disabled'}
  <Button
    disabled
    focusableWhenDisabled
    nativeButton={false}
    {onclick}
    {onmousedown}
    {onpointerdown}
    {onkeydown}
  >
    {#snippet render(props)}
      <span {...props}>Disabled</span>
    {/snippet}
  </Button>
{/if}
