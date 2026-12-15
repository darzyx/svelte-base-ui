<script lang="ts">
  import { expectType } from '../test/expectType.js';
  import { Avatar, type ImageLoadingStatus } from './index.js';
</script>

<!-- `Avatar.Image` accepts and forwards the native responsive/loading `<img>` props. -->
<Avatar.Root>
  {#snippet render(props, state)}
    {expectType<ImageLoadingStatus, typeof state.imageLoadingStatus>(state.imageLoadingStatus)}
    <span {...props}></span>
  {/snippet}
  <Avatar.Image
    crossorigin="anonymous"
    keepMounted
    referrerpolicy="no-referrer"
    sizes="48px"
    srcset="avatar.png 1x, avatar@2x.png 2x"
    onLoadingStatusChange={(status) => {
      expectType<ImageLoadingStatus, typeof status>(status);
    }}
  >
    {#snippet render(props, state)}
      {expectType<string | null | undefined, typeof props.src>(props.src)}
      {expectType<string | null | undefined, typeof props.alt>(props.alt)}
      {expectType<ImageLoadingStatus, typeof state.imageLoadingStatus>(state.imageLoadingStatus)}
      <img alt="" {...props} />
    {/snippet}
  </Avatar.Image>
  <Avatar.Fallback delay={100}>
    {#snippet render(props, state)}
      {expectType<ImageLoadingStatus, typeof state.imageLoadingStatus>(state.imageLoadingStatus)}
      <span {...props}></span>
    {/snippet}
  </Avatar.Fallback>
</Avatar.Root>
