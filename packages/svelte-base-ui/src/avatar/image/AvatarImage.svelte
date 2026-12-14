<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import type { AvatarImageProps, AvatarImageState, ImageLoadingStatus } from '../types.js';
  import { useAvatarRootContext } from '../root/AvatarRootContext.svelte.js';
  import { avatarStateAttributesMapping } from '../root/stateAttributesMapping.js';

  const stateAttributesMapping: StateAttributesMapping<AvatarImageState> = {
    ...avatarStateAttributesMapping,
    ...transitionStatusMapping,
  };

  let {
    onLoadingStatusChange,
    keepMounted = false,
    sizes,
    srcset,
    src,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLImageElement | null | undefined>(),
    ...restProps
  }: AvatarImageProps = $props();

  const root = useAvatarRootContext();
  let imageLoadingStatus = $state<ImageLoadingStatus>('idle');
  let imageEl = $state.raw<HTMLImageElement | null>(null);
  let initialCommit = true;

  // Preload image when not keepMounted
  $effect.pre(() => {
    if (keepMounted) {
      return undefined;
    }
    const currentSrc = src;
    const currentSrcSet = srcset;
    const currentSizes = sizes;
    const currentCrossOrigin = restProps.crossorigin;
    const currentReferrerPolicy = restProps.referrerpolicy;

    if (!currentSrc && !currentSrcSet) {
      imageLoadingStatus = 'error';
      return undefined;
    }

    let isMounted = true;
    const image = new window.Image();

    imageLoadingStatus = 'loading';
    image.onload = () => {
      if (isMounted) imageLoadingStatus = 'loaded';
    };
    image.onerror = () => {
      if (isMounted) imageLoadingStatus = 'error';
    };

    if (currentReferrerPolicy) {
      image.referrerPolicy = String(currentReferrerPolicy);
    }
    image.crossOrigin = currentCrossOrigin ?? null;
    if (currentSizes) {
      image.sizes = String(currentSizes);
    }
    if (currentSrcSet) {
      image.srcset = String(currentSrcSet);
    }
    if (currentSrc) {
      image.src = String(currentSrc);
    }

    if (image.complete) {
      imageLoadingStatus = image.naturalWidth > 0 ? 'loaded' : 'error';
    }

    return () => {
      isMounted = false;
    };
  });

  const isVisible = $derived(imageLoadingStatus === 'loaded');
  const transition = createTransitionStatus(() => isVisible);

  function syncKeepMountedImage(image: HTMLImageElement, isFirst: boolean): void {
    if (!image.complete) {
      imageLoadingStatus = 'loading';
      return;
    }

    const status: ImageLoadingStatus = image.naturalWidth > 0 ? 'loaded' : 'error';
    if (status === 'loaded' && isFirst) {
      transition.setMounted(true);
    }
    imageLoadingStatus = status;
  }

  // Sync keepMounted image status from the live <img> element
  $effect.pre(() => {
    if (!keepMounted) {
      return undefined;
    }
    void src;
    void srcset;
    void sizes;
    void restProps.crossorigin;
    void restProps.referrerpolicy;

    const image = imageEl;
    if (!image) {
      return undefined;
    }

    const isFirst = initialCommit;
    initialCommit = false;
    syncKeepMountedImage(image, isFirst);

    if (typeof MutationObserver === 'undefined') {
      return undefined;
    }

    const observer = new MutationObserver(() => {
      syncKeepMountedImage(image, false);
    });
    observer.observe(image, {
      attributes: true,
      attributeFilter: ['src', 'srcset', 'sizes', 'crossorigin', 'referrerpolicy'],
    });

    return () => {
      observer.disconnect();
    };
  });

  // Notify root context & consumer callback
  $effect.pre(() => {
    const status = imageLoadingStatus;
    if (status !== 'idle') {
      untrack(() => {
        onLoadingStatusChange?.(status);
        root.setImageLoadingStatus(status);
      });
    }
  });

  // Reset root status on unmount
  $effect(() => {
    return () => {
      root.setImageLoadingStatus('idle');
    };
  });

  createOpenChangeComplete({
    enabled: () => !isVisible,
    open: () => isVisible,
    getElement: () => imageEl,
    onComplete: () => {
      if (!isVisible) {
        transition.setMounted(false);
      }
    },
  });

  const componentState = $derived<AvatarImageState>({
    imageLoadingStatus,
    transitionStatus:
      keepMounted && transition.transitionStatus === 'ending'
        ? undefined
        : transition.transitionStatus,
  });

  const shouldRender = $derived(keepMounted || transition.mounted);

  const renderProps = $derived.by(() => {
    const statusProps = keepMounted
      ? {
          'data-loading': imageLoadingStatus === 'loading' ? '' : undefined,
          'data-error': imageLoadingStatus === 'error' ? '' : undefined,
          'aria-hidden': imageLoadingStatus !== 'loaded' || undefined,
          onload: () => {
            imageLoadingStatus = 'loaded';
          },
          onerror: () => {
            imageLoadingStatus = 'error';
          },
        }
      : undefined;

    // Applied after every other prop so attributes configuring the request (`loading`, `crossorigin`,
    // `referrerpolicy`, `sizes`, `srcset`) precede `src`.
    const sourceProps: Record<string, any> = {};
    if (sizes !== undefined) sourceProps.sizes = sizes;
    if (srcset !== undefined) sourceProps.srcset = srcset;
    if (src !== undefined) sourceProps.src = src;

    return [statusProps, restProps, sourceProps];
  });
</script>

<Render
  defaultTagName="img"
  enabled={shouldRender}
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    imageEl = node;
    if (node && keepMounted && initialCommit) {
      initialCommit = false;
      syncKeepMountedImage(node, true);
    }
  }}
  props={renderProps}
/>
