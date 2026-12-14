<script lang="ts">
  import { createDrawerSnapPoints } from '../createDrawerSnapPoints.svelte.js';

  const snap = createDrawerSnapPoints();
</script>

<output data-testid="snap-point-probe">
  {JSON.stringify({
    resolvedSnapPoints: snap.resolvedSnapPoints,
    activeSnapPointOffset: snap.activeSnapPointOffset,
  })}
</output>
