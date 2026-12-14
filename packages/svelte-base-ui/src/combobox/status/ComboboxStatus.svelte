<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createInitialLiveRegionTextMutation } from '../utils/createInitialLiveRegionTextMutation.svelte.js';
  import type { ComboboxStatusProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxStatusProps = $props();

  const liveRegionAttachment = createInitialLiveRegionTextMutation(() => true);

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      role: 'status',
      'aria-live': 'polite' as const,
      'aria-atomic': 'true' as const,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={liveRegionAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
