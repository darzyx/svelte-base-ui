<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Menu } from '../index.js';
</script>

<!-- `Menu.LinkItem` exposes the native `<a>` props in its `render` snippet. -->
<Menu.LinkItem>
  {#snippet render(props)}
    {@const _checkHref = expectType<string | null | undefined, typeof props.href>(props.href)}
    <a {...props}>Link</a>
  {/snippet}
</Menu.LinkItem>
