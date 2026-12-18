<script lang="ts">
  import { mount, unmount, untrack } from 'svelte';
  import ListboxBrowserHost from './ListboxBrowserHost.svelte';

  let {
    names = ['a', 'b', 'c', 'd'],
    keyPrefix = '',
    onReady = undefined,
  }: {
    names?: string[];
    keyPrefix?: string;
    onReady?: (ctx: { root: ShadowRoot; container: HTMLDivElement }) => void;
  } = $props();

  let shadowProps = $state({
    mode: 'closedShadow' as const,
    names: ['a', 'b', 'c', 'd'],
    keyPrefix: '',
  });

  $effect.pre(() => {
    shadowProps.names = names;
    shadowProps.keyPrefix = keyPrefix;
  });

  function attachClosedShadow(host: HTMLDivElement) {
    const root = host.attachShadow({ mode: 'closed' });
    const container = root.appendChild(document.createElement('div'));
    const instance = untrack(() =>
      mount(ListboxBrowserHost, { target: container, props: shadowProps }),
    );
    untrack(() => onReady?.({ root, container }));
    return () => {
      unmount(instance);
    };
  }
</script>

<div {@attach attachClosedShadow}></div>
