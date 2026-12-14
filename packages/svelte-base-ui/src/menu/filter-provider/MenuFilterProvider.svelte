<script lang="ts">
  import { setMenuFilterProviderContext } from '../filter/MenuFilterState.svelte.js';
  import type { MenuFilterProviderProps } from '../types.js';

  let {
    value = $bindable<string | undefined>(),
    defaultValue = '',
    onValueChange,
    filter,
    autoHighlight = false,
    locale,
    children,
  }: MenuFilterProviderProps = $props();

  setMenuFilterProviderContext({
    get value() {
      return value;
    },
    get defaultValue() {
      return defaultValue;
    },
    get onValueChange() {
      return onValueChange;
    },
    get filter() {
      return filter;
    },
    get autoHighlight() {
      return autoHighlight;
    },
    get locale() {
      return locale;
    },
    writeValue(next: string) {
      value = next;
    },
  });
</script>

{@render children?.()}
