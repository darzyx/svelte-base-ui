<script lang="ts" generics="Payload = unknown">
  import {
    setMenuParentContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import MenuRoot from '../root/MenuRoot.svelte';
  import type { MenuSubmenuRootProps } from '../types.js';

  let {
    open = $bindable<boolean | undefined>(),
    triggerId = $bindable<string | null | undefined>(),
    ...restProps
  }: MenuSubmenuRootProps<Payload> = $props();

  const parentStore = useMenuRootContext();
  setMenuParentContext(parentStore);
</script>

<MenuRoot bind:open bind:triggerId isSubmenu={true} {...restProps} />
