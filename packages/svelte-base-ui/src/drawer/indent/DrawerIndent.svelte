<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useDrawerProviderContext } from '../DrawerContext.svelte.js';
  import type { DrawerIndentProps, DrawerIndentState } from '../types.js';
  import {
    DRAWER_SWIPE_PROGRESS_VAR,
    DRAWER_HEIGHT_VAR,
  } from '../utils/constants.js';

  const stateAttributesMapping: StateAttributesMapping<DrawerIndentState> = {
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
  }: DrawerIndentProps = $props();

  const providerContext = useDrawerProviderContext();
  const active = $derived(providerContext?.active ?? false);
  const visualStateStore = providerContext?.visualStateStore;

  const indentAttachment: Attachment<HTMLElement> = (node) => {
    if (!visualStateStore) {
      return undefined;
    }

    const syncVisualState = () => {
      const { swipeProgress, frontmostHeight } = visualStateStore.getSnapshot();
      if (swipeProgress <= 0) {
        node.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
      } else {
        node.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, `${swipeProgress}`);
      }

      if (frontmostHeight <= 0) {
        node.style.removeProperty(DRAWER_HEIGHT_VAR);
      } else {
        node.style.setProperty(DRAWER_HEIGHT_VAR, `${frontmostHeight}px`);
      }
    };

    syncVisualState();

    const unsubscribe = visualStateStore.subscribe(syncVisualState);
    return () => {
      unsubscribe();
      node.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
      node.style.removeProperty(DRAWER_HEIGHT_VAR);
    };
  };

  const componentState = $derived<DrawerIndentState>({
    active,
  });

  const renderProps = $derived([
    {
      style: {
        [DRAWER_SWIPE_PROGRESS_VAR]: '0',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={indentAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
