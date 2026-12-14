<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useMenuFilterContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuInputProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: MenuInputProps = $props();

  const store = useMenuRootContext();
  const filterCtx = useMenuFilterContext();

  function oninput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    filterCtx.setQuery(target.value);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(1, true);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      store.moveHighlight(-1, true);
    } else if (event.key === 'Enter' && store.highlightedElement) {
      event.preventDefault();
      store.highlightedElement.click();
    } else if (event.key !== 'Escape') {
      // Let text keys type into the input rather than triggering popup typeahead
      event.stopPropagation();
    }
  }

  const componentState: Record<string, never> = {};

  const renderProps = $derived([
    {
      type: 'text',
      value: filterCtx.query,
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: false,
      oninput,
      onkeydown,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
/>
