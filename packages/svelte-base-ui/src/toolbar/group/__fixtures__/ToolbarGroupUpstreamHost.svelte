<script lang="ts">
  import { Toolbar } from '../../index.js';

  interface Props {
    scenario: 'basic' | 'disabled';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'basic'}
  <Toolbar.Root>
    <Toolbar.Group data-testid="group" />
  </Toolbar.Root>
{:else if scenario === 'disabled'}
  <Toolbar.Root>
    <Toolbar.Group disabled>
      <Toolbar.Button />
      <Toolbar.Link href="https://base-ui.com">Link</Toolbar.Link>
      <Toolbar.Input value="" />
    </Toolbar.Group>
  </Toolbar.Root>
{/if}
