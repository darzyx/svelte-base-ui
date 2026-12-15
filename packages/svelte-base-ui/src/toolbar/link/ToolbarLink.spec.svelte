<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Toolbar } from '../index.js';
</script>

<!-- `Toolbar.Link` exposes the native `<a>` props in its `render` snippet. -->
<Toolbar.Link>
  {#snippet render(props)}
    {@const _checkHref = expectType<string | null | undefined, typeof props.href>(props.href)}
    <a {...props}>Link</a>
  {/snippet}
</Toolbar.Link>
