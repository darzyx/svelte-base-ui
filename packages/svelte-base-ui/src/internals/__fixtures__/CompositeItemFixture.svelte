<script lang="ts">
  import { createCompositeItem } from '../composite/createCompositeItem.svelte.js';

  interface Props {
    testId?: string;
    active?: boolean;
    disabledAttr?: boolean;
    ariaDisabled?: boolean;
    hidden?: boolean;
    text?: string;
  }

  let {
    testId,
    active = false,
    disabledAttr = false,
    ariaDisabled = false,
    hidden = false,
    text = '',
  }: Props = $props();

  const item = createCompositeItem();
</script>

{#if disabledAttr}
  <span
    data-testid={testId}
    data-disabled=""
    aria-disabled="true"
    {...(item.getProps() as Record<string, any>)}
    style={hidden ? 'display: none;' : undefined}
  >
    {text}
  </span>
{:else}
  <div
    data-testid={testId}
    data-composite-item-active={active ? '' : undefined}
    aria-disabled={ariaDisabled ? 'true' : undefined}
    {...(item.getProps() as Record<string, any>)}
    style={hidden ? 'display: none;' : undefined}
  >
    {text}
  </div>
{/if}
