<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { ProgressLabelProps } from '../types.js';
  import { useProgressRootContext } from '../root/ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: ProgressLabelProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = useProgressRootContext();

  $effect.pre(() => {
    root.setLabelId(id);
    return () => {
      root.setLabelId(undefined);
    };
  });

  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={root.state}
  stateAttributesMapping={progressStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
