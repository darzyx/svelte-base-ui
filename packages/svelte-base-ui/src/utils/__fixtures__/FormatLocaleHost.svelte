<script lang="ts">
  import { createFormatLocale } from '../createFormatLocale.svelte.js';

  let {
    locale,
    onRead,
  }: {
    locale?: Intl.LocalesArgument | undefined;
    onRead?: (value: Intl.LocalesArgument | undefined) => void;
  } = $props();

  const formatLocale = createFormatLocale(() => locale);

  $effect.pre(() => {
    onRead?.(formatLocale.current);
  });
</script>

<span data-testid="locale">{String(formatLocale.current)}</span>
