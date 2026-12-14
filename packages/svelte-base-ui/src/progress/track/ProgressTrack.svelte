<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { ProgressTrackProps } from '../types.js';
  import { useProgressRootContext } from '../root/ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ProgressTrackProps = $props();

  const root = useProgressRootContext();
</script>

<Render
  defaultTagName="div"
  {render}
  state={root.state}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  externalProps={restProps}
>
  {@render children?.()}
</Render>
