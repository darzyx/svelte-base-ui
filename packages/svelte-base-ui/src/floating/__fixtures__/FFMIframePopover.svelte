<script lang="ts">
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    createClick,
    createDismiss,
  } from '../index.js';

  interface Props {
    iframeRoot: HTMLElement;
  }

  let { iframeRoot }: Props = $props();

  let open = $state(false);
  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(next) {
      open = next;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const click = createClick(rootStore);
  const dismiss = createDismiss(rootStore);

  const refProps = $derived(mergeProps(click().reference ?? {}, dismiss().reference ?? {}));
  const floatProps = $derived(mergeProps(click().floating ?? {}, dismiss().floating ?? {}));
</script>

<div>
  <a href="#prev">prev iframe link</a>
  <button bind:this={refEl} {...refProps}>Open</button>
  {#if open}
    <FloatingPortal container={iframeRoot}>
      <FloatingFocusManager context={rootStore} modal={false}>
        <div bind:this={floatingEl} {...floatProps}>
          <div data-testid="popover">
            <a href="#p1">popover link 1</a>
            <a href="#p2">popover link 2</a>
          </div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
  <a href="#next">next iframe link</a>
</div>
