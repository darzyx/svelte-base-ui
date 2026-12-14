<script lang="ts">
  import { Avatar, type ImageLoadingStatus } from '../index.js';

  let {
    src,
    alt = 'User avatar',
    delay = 0,
    keepMounted = false,
    onLoadingStatusChange,
  }: {
    src?: string;
    alt?: string;
    delay?: number;
    keepMounted?: boolean;
    onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
  } = $props();
</script>

<Avatar.Root data-testid="root">
  <Avatar.Image {src} {alt} {keepMounted} {onLoadingStatusChange} data-testid="image" />
  <Avatar.Fallback {delay} data-testid="fallback">JD</Avatar.Fallback>
</Avatar.Root>
