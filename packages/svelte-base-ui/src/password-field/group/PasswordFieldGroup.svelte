<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { usePasswordFieldRootContext } from '../root/PasswordFieldRootContext.svelte.js';
  import type { PasswordFieldGroupProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PasswordFieldGroupProps = $props();

  const root = usePasswordFieldRootContext();
</script>

<Render
  defaultTagName="div"
  {render}
  state={root.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
