<script lang="ts">
  import { Toolbar } from '../../index.js';
  import type { Orientation } from '../../../types/index.js';

  interface Props {
    toolbarOrientation?: Orientation;
    separatorOrientation?: Orientation;
  }

  let { toolbarOrientation = 'horizontal', separatorOrientation }: Props = $props();
</script>

<Toolbar.Root orientation={toolbarOrientation}>
  <Toolbar.Separator orientation={separatorOrientation} />
</Toolbar.Root>
