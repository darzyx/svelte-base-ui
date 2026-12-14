<script lang="ts">
  import { LabelableProvider } from '../../internals/labelable-provider/index.js';
  import FieldRootInner from './FieldRootInner.svelte';
  import type { FieldRootProps } from '../types.js';

  let {
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldRootProps = $props();

  let innerInstance = $state<{ validate: () => void } | null>(null);

  export function validate(): void {
    innerInstance?.validate();
  }
</script>

<LabelableProvider>
  <FieldRootInner bind:this={innerInstance} bind:ref {...restProps}>
    {@render children?.()}
  </FieldRootInner>
</LabelableProvider>
