# CSPProvider

Configures Content Security Policy (`nonce` or `disableStyleElements`) for inline `<style>` and prehydration `<script>` elements rendered by `svelte-base-ui`.

```svelte
<script lang="ts">
  import { CSPProvider } from 'svelte-base-ui/csp-provider';
</script>

<CSPProvider nonce={data.cspNonce}>
  {@render children()}
</CSPProvider>
```
