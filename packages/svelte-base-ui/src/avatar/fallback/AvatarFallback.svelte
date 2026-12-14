<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import type { AvatarFallbackProps, AvatarFallbackState } from '../types.js';
  import { useAvatarRootContext } from '../root/AvatarRootContext.svelte.js';
  import { avatarStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    delay = 0,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: AvatarFallbackProps = $props();

  const root = useAvatarRootContext();
  let delayPassed = $state(untrack(() => delay === 0));
  const timeout = createTimeout();

  $effect(() => {
    if (delay > 0) {
      timeout.start(delay, () => {
        delayPassed = true;
      });
    } else {
      delayPassed = true;
    }
    return timeout.clear;
  });

  const componentState = $derived<AvatarFallbackState>({
    imageLoadingStatus: root.imageLoadingStatus,
  });

  const enabled = $derived(root.imageLoadingStatus !== 'loaded' && (delay === 0 || delayPassed));
</script>

<Render
  defaultTagName="span"
  {enabled}
  {render}
  state={componentState}
  stateAttributesMapping={avatarStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  externalProps={restProps}
>
  {@render children?.()}
</Render>
