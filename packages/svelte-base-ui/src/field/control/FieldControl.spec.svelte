<script lang="ts">
  import { Field } from '../index.js';

  let ref = $state<HTMLTextAreaElement | null>(null);
</script>

<Field.Control bind:ref>
  {#snippet render(props)}
    <textarea {...props}></textarea>
  {/snippet}
</Field.Control>
