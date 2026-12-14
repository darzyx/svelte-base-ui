<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import type { ProgressIndicatorProps } from '../types.js';
  import { useProgressRootContext } from '../root/ProgressRootContext.svelte.js';
  import { progressStateAttributesMapping } from '../root/stateAttributesMapping.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ProgressIndicatorProps = $props();

  const root = useProgressRootContext();

  const indicatorStyle = $derived<StyleProperties | undefined>(
    root.percentageValue == null
      ? undefined
      : {
          insetInlineStart: 0,
          height: 'inherit',
          width: `${root.percentageValue}%`,
        },
  );

  const internalProps = $derived([{ style: indicatorStyle }]);
</script>

<Render
  defaultTagName="div"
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
