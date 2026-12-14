<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDrawerProviderContext } from '../DrawerContext.svelte.js';
  import type { DrawerIndentBackgroundProps, DrawerIndentBackgroundState } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<DrawerIndentBackgroundState> = {
    active(value) {
      return value ? { 'data-active': '' } : { 'data-inactive': '' };
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerIndentBackgroundProps = $props();

  const providerContext = useDrawerProviderContext();
  const active = $derived(providerContext?.active ?? false);

  const componentState = $derived<DrawerIndentBackgroundState>({
    active,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={restProps}
>
  {@render children?.()}
</Render>
