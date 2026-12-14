<script lang="ts">
  import { createCompositeListItem } from '../index.js';

  interface Props {
    testId: string;
    kind: string;
  }

  let { testId, kind }: Props = $props();

  const metadata = $derived({ kind });
  const item = createCompositeListItem({
    metadata: () => metadata,
  });
</script>

<div {@attach item.attachment} data-testid={testId}></div>
