<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { PreviewCard } from '../index.js';
</script>

<!-- `PreviewCard.Trigger` exposes the native `<a>` props in its `render` snippet. -->
<PreviewCard.Trigger>
  {#snippet render(props)}
    {expectType<string | null | undefined, typeof props.href>(props.href)}
    <a {...props}>Preview</a>
  {/snippet}
</PreviewCard.Trigger>
