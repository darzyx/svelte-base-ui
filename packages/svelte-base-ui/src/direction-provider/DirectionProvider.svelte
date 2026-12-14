<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setDirectionContext, type TextDirection } from '../internals/direction-context/index.js';

  export interface DirectionProviderProps {
    direction?: TextDirection | undefined;
    children?: Snippet | undefined;
  }

  let { direction = 'ltr', children }: DirectionProviderProps = $props();

  setDirectionContext({
    get current() {
      return direction;
    },
    get direction() {
      return direction;
    },
  });
</script>

{@render children?.()}
