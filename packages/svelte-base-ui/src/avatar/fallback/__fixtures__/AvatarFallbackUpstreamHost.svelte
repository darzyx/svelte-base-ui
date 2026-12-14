<script lang="ts">
  import { Avatar } from '../../index.js';

  interface Props {
    scenario:
      | 'basic-loaded'
      | 'basic-error'
      | 'unmount-image'
      | 'delay'
      | 'loading-state'
      | 'regression-switch';
    delay?: number;
  }

  let { scenario, delay }: Props = $props();

  let showImage = $state(true);
  let showLoadingImage = $state(false);
</script>

{#if scenario === 'basic-loaded'}
  <Avatar.Root>
    <Avatar.Image src="avatar.png" />
    <Avatar.Fallback data-testid="fallback" />
  </Avatar.Root>
{:else if scenario === 'basic-error'}
  <Avatar.Root>
    <Avatar.Image />
    <Avatar.Fallback>AC</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'unmount-image'}
  <div>
    <button type="button" onclick={() => (showImage = false)}>Hide image</button>
    <Avatar.Root>
      {#if showImage}
        <Avatar.Image data-testid="image" src="avatar.png" />
      {/if}
      <Avatar.Fallback data-testid="fallback">AC</Avatar.Fallback>
    </Avatar.Root>
  </div>
{:else if scenario === 'delay'}
  <Avatar.Root>
    <Avatar.Image />
    <Avatar.Fallback {delay}>AC</Avatar.Fallback>
  </Avatar.Root>
{:else if scenario === 'loading-state'}
  <div>
    <button type="button" onclick={() => (showLoadingImage = true)}>Show image</button>
    <Avatar.Root>
      <Avatar.Image data-testid="image" src={showLoadingImage ? 'avatar.png' : undefined} />
      <Avatar.Fallback data-testid="fallback">AC</Avatar.Fallback>
    </Avatar.Root>
  </div>
{:else if scenario === 'regression-switch'}
  <div>
    <button type="button" onclick={() => (showLoadingImage = true)}>Show image</button>
    <Avatar.Root>
      <Avatar.Image data-testid="image" src={showLoadingImage ? 'avatar.png' : undefined} />
      <Avatar.Fallback class="animation-test-fallback" data-testid="fallback">AC</Avatar.Fallback>
    </Avatar.Root>
  </div>
{/if}
