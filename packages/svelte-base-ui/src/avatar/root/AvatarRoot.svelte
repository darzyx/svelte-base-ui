<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { AvatarRootProps, AvatarRootState, ImageLoadingStatus } from '../types.js';
  import { setAvatarRootContext } from './AvatarRootContext.svelte.js';
  import { avatarStateAttributesMapping } from './stateAttributesMapping.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: AvatarRootProps = $props();

  let imageLoadingStatus = $state<ImageLoadingStatus>('idle');

  setAvatarRootContext({
    get imageLoadingStatus() {
      return imageLoadingStatus;
    },
    setImageLoadingStatus(status) {
      imageLoadingStatus = status;
    },
  });

  const componentState = $derived<AvatarRootState>({ imageLoadingStatus });
</script>

<Render
  defaultTagName="span"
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
