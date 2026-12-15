<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { NavigationMenu } from '../index.js';
</script>

<!-- `NavigationMenu.Link` exposes the native `<a>` props in its `render` snippet. -->
<NavigationMenu.Link>
  {#snippet render(props)}
    {@const _checkHref = expectType<string | null | undefined, typeof props.href>(props.href)}
    <a {...props}>Link</a>
  {/snippet}
</NavigationMenu.Link>
