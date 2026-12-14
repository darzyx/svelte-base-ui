<script lang="ts">
  import { Avatar } from '../../index.js';
  import type { BaseUIEvent } from '../../../types/index.js';
  import type { ImageLoadingStatus } from '../../types.js';

  interface Props {
    scenario:
      | 'native-props'
      | 'srcset-only'
      | 'responsive-probe'
      | 'status-change'
      | 'keep-mounted-basic'
      | 'keep-mounted-events'
      | 'keep-mounted-prevent'
      | 'keep-mounted-render-src'
      | 'keep-mounted-src-change'
      | 'keep-mounted-alt'
      | 'keep-mounted-aria-hidden-false'
      | 'keep-mounted-render-source-props'
      | 'keep-mounted-prop-order'
      | 'keep-mounted-no-src'
      | 'keep-mounted-render-class'
      | 'keep-mounted-detached-ref'
      | 'keep-mounted-ssr'
      | 'cached-ssr'
      | 'cached-src'
      | 'anim-enter'
      | 'anim-exit'
      | 'anim-exit-long'
      | 'anim-keep-mounted';
    src?: string;
    className?: string;
    alt?: string;
    onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
    onload?: (event: BaseUIEvent<Event>) => void;
    onerror?: (event: BaseUIEvent<Event>) => void;
    onKeys?: (keys: string[]) => void;
    onTransitionEnd?: () => void;
    onImageRef?: (el: HTMLImageElement | null) => void;
  }

  let {
    scenario,
    src,
    className = 'initial',
    alt = 'Jane Doe',
    onLoadingStatusChange,
    onload,
    onerror,
    onKeys,
    onTransitionEnd,
    onImageRef,
  }: Props = $props();

  let showEnterImage = $state(false);
  let showExitImage = $state(true);
  let imageRef = $state<HTMLImageElement | null | undefined>(null);

  $effect(() => {
    onImageRef?.(imageRef ?? null);
  });
</script>

{#if scenario === 'native-props'}
  <Avatar.Root>
    <Avatar.Image
      crossorigin="anonymous"
      data-testid="image"
      referrerpolicy="no-referrer"
      sizes="48px"
      src="avatar.png"
      srcset="avatar.png 1x, avatar@2x.png 2x"
    />
  </Avatar.Root>
{:else if scenario === 'srcset-only'}
  <Avatar.Root>
    <Avatar.Image data-testid="image" sizes="48px" srcset="avatar.png 1x" />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'responsive-probe'}
  <Avatar.Root>
    <Avatar.Image sizes="48px" src="fallback.png" srcset="avatar.png 1x, avatar@2x.png 2x" />
  </Avatar.Root>
{:else if scenario === 'status-change'}
  <Avatar.Root>
    <Avatar.Image src="avatar.png" {onLoadingStatusChange} />
  </Avatar.Root>
{:else if scenario === 'keep-mounted-basic'}
  <Avatar.Root>
    <Avatar.Image
      data-testid="image"
      keepMounted
      src={src ?? 'avatar.png'}
      {alt}
      {onLoadingStatusChange}
    />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-events'}
  <Avatar.Root>
    <Avatar.Image
      data-testid="image"
      keepMounted
      src="avatar.png"
      {onload}
      {onerror}
      {onLoadingStatusChange}
    />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-prevent'}
  <Avatar.Root>
    <Avatar.Image
      data-testid="image"
      keepMounted
      onload={(event) => event.preventBaseUIHandler()}
      {onLoadingStatusChange}
      src="avatar.png"
    />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-render-src'}
  <Avatar.Root>
    <Avatar.Image keepMounted {onLoadingStatusChange}>
      {#snippet render(props)}
        <img alt="" data-testid="image" {src} {...props} />
      {/snippet}
    </Avatar.Image>
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-src-change'}
  <Avatar.Root>
    <Avatar.Image data-testid="image" keepMounted {src} {onLoadingStatusChange} />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-alt'}
  <Avatar.Root>
    <Avatar.Image alt="Jane Doe" data-testid="image" keepMounted src={src ?? 'avatar.png'} />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-aria-hidden-false'}
  <Avatar.Root>
    <Avatar.Image
      alt="Jane Doe"
      aria-hidden={false}
      data-testid="image"
      keepMounted
      src="avatar.png"
    />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-render-source-props'}
  <Avatar.Root>
    <Avatar.Image keepMounted>
      {#snippet render(props)}
        <img
          alt=""
          data-testid="image"
          sizes="48px"
          src="avatar.png"
          srcset="avatar.png 1x"
          {...props}
        />
      {/snippet}
    </Avatar.Image>
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-prop-order'}
  <Avatar.Root>
    <Avatar.Image
      keepMounted
      src="avatar.png"
      loading="lazy"
      sizes="48px"
      srcset="avatar.png 1x, avatar@2x.png 2x"
    >
      {#snippet render(props)}
        {@const _ = onKeys?.(Object.keys(props))}
        <img alt="" {...props} />
      {/snippet}
    </Avatar.Image>
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-no-src'}
  <Avatar.Root>
    <Avatar.Image data-testid="image" keepMounted {onLoadingStatusChange} />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-render-class'}
  <Avatar.Root>
    <Avatar.Image keepMounted {onLoadingStatusChange}>
      {#snippet render(props)}
        <img alt="" class={className} data-testid="image" {src} {...props} />
      {/snippet}
    </Avatar.Image>
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-detached-ref'}
  <Avatar.Root>
    <Avatar.Image keepMounted {onLoadingStatusChange}>
      {#snippet render(props)}
        <img
          alt=""
          class={className}
          data-testid="image"
          {src}
          onload={props.onload}
          onerror={props.onerror}
        />
      {/snippet}
    </Avatar.Image>
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'keep-mounted-ssr'}
  <Avatar.Root>
    <Avatar.Image data-testid="image" keepMounted {src} {alt} />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'cached-ssr'}
  <Avatar.Root>
    <Avatar.Image {src} {alt} />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'cached-src'}
  <Avatar.Root>
    <Avatar.Image src="https://example.com/cached-avatar.png" alt="Jane Doe" />
    <Avatar.Fallback>JD</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'anim-enter'}
  <div>
    <button type="button" onclick={() => (showEnterImage = true)}>Show image</button>
    <Avatar.Root>
      <Avatar.Image
        class="animation-test-image"
        data-testid="image"
        ontransitionend={onTransitionEnd}
        bind:ref={imageRef}
        src={showEnterImage ? 'avatar.png' : undefined}
      />
    </Avatar.Root>
  </div>
{:else if scenario === 'anim-exit' || scenario === 'anim-exit-long'}
  <div>
    <button type="button" onclick={() => (showExitImage = false)}>Hide image</button>
    <Avatar.Root>
      <Avatar.Image
        class="animation-test-image"
        data-testid="image"
        src={showExitImage ? 'avatar.png' : undefined}
      />
    </Avatar.Root>
  </div>
{:else if scenario === 'anim-keep-mounted'}
  <div>
    <Avatar.Root>
      <Avatar.Image class="animation-test-image" data-testid="image" keepMounted {src} />
    </Avatar.Root>
  </div>
{/if}
