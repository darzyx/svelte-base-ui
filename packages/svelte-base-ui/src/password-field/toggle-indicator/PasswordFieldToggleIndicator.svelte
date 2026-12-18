<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import { usePasswordFieldRootContext } from '../root/PasswordFieldRootContext.svelte.js';
  import { usePasswordFieldToggleContext } from '../toggle/PasswordFieldToggleContext.svelte.js';
  import type {
    PasswordFieldToggleIndicatorProps,
    PasswordFieldToggleIndicatorState,
  } from '../types.js';

  let {
    match,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLSpanElement | null | undefined>(),
    children,
    ...restProps
  }: PasswordFieldToggleIndicatorProps = $props();

  const root = usePasswordFieldRootContext();
  const toggle = usePasswordFieldToggleContext();

  // Inside a toggle, the indicator follows the toggle's own `disabled` prop too.
  const disabled = $derived(toggle ? toggle.disabled : root.state.disabled);

  // Without `match`, the indicator always renders and reflects the state through `data-revealed`.
  const rendered = $derived(match === undefined || (match === 'on') === root.state.revealed);

  const transition = createTransitionStatus(() => rendered);

  let indicatorEl = $state.raw<HTMLSpanElement | null>(null);

  createOpenChangeComplete({
    batch: true,
    enabled: () => !rendered,
    open: () => rendered,
    getElement: () => indicatorEl,
    onComplete() {
      if (!rendered) {
        transition.setMounted(false);
      }
    },
  });

  const componentState = $derived<PasswordFieldToggleIndicatorState>({
    revealed: root.state.revealed,
    disabled,
    transitionStatus: transition.transitionStatus,
  });

  const renderProps = $derived([{ 'aria-hidden': true }, restProps]);
</script>

<Render
  defaultTagName="span"
  enabled={transition.mounted}
  {render}
  state={componentState}
  stateAttributesMapping={transitionStatusMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    indicatorEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
