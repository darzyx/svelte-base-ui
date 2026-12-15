<script lang="ts">
  import { Button } from './index.js';
</script>

<Button />
<Button type="submit" form="form-id" name="action" />

<Button nativeButton={false}>
  {#snippet render(props)}
    <span {...props}></span>
  {/snippet}
</Button>

<Button nativeButton={false}>
  {#snippet render(props)}
    <div {...props}></div>
  {/snippet}
</Button>

<Button nativeButton={false} disabled>
  {#snippet render(props)}
    <span {...props}></span>
  {/snippet}
</Button>

<Button nativeButton={false} type="submit" />
