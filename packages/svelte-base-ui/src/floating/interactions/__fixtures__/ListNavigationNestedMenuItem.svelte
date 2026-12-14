<script lang="ts">
  import { mergePropsN } from '../../../merge-props/index.js';
  import { useFloatingTree } from '../../index.js';
  import { getNestedMenuContext } from './ListNavigationNestedMenuContext.svelte.js';

  interface Props {
    label: string;
    disabled?: boolean;
  }

  let { label, disabled = false }: Props = $props();

  const menu = getNestedMenuContext();
  const tree = useFloatingTree();

  let itemNode = $state.raw<HTMLElement | null>(null);

  const itemAttachment = (node: HTMLElement) => {
    itemNode = node;
    const unregister = menu?.registerItem(node, disabled ? null : label);
    return () => {
      unregister?.();
      if (itemNode === node) {
        itemNode = null;
      }
    };
  };

  const index = $derived(menu ? menu.getItemIndex(itemNode) : -1);
  const isActive = $derived(menu != null && index === menu.activeIndex);

  const mergedProps = $derived(
    mergePropsN([
      menu?.itemProps,
      {
        onclick() {
          tree?.events.emit('click');
        },
        onfocus() {
          menu?.setHasFocusInside(true);
        },
      },
    ]),
  );
</script>

<button
  type="button"
  role="menuitem"
  {disabled}
  tabindex={isActive ? 0 : -1}
  {@attach itemAttachment}
  {...mergedProps}
>
  {label}
</button>
