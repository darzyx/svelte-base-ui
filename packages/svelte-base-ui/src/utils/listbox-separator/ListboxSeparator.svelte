<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { BaseUIComponentProps, Orientation } from '../../internals/types.js';

  export interface ListboxSeparatorState {
    orientation: Orientation;
  }

  export interface ListboxSeparatorProps extends BaseUIComponentProps<
    'div',
    ListboxSeparatorState
  > {
    /**
     * The orientation of the separator.
     * @default 'horizontal'
     */
    orientation?: Orientation | undefined;
  }

  let {
    orientation = 'horizontal',
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxSeparatorProps = $props();

  const componentState = $derived<ListboxSeparatorState>({ orientation });
  const renderProps = $derived([{ role: 'presentation' }, restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
