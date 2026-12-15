<script lang="ts">
  import { Input } from './index.js';

  let ref = $state<HTMLTextAreaElement | null>(null);
</script>

<Input bind:ref>
  {#snippet render(props)}
    <textarea {...props}></textarea>
  {/snippet}
</Input>
