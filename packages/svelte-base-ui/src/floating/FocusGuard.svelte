<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { platform } from '../utils/platform/index.js';
  import { serializeStyle } from '../utils/style.js';
  import { visuallyHidden } from '../utils/visuallyHidden.js';

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    ref?: HTMLSpanElement | null | undefined;
  }

  let { ref = $bindable<HTMLSpanElement | null | undefined>(), ...restProps }: Props = $props();

  let role = $state<'button' | undefined>(undefined);
  const guardStyle = serializeStyle(visuallyHidden);

  $effect.pre(() => {
    // VoiceOver on WebKit triggers `onfocus` for virtual cursor movement only on
    // focusable/role-button elements through WebKit's NSAccessibility path.
    if (platform.screenReader.voiceOver && platform.engine.webkit) {
      role = 'button';
    }
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span
  bind:this={ref}
  {...restProps}
  style={guardStyle}
  aria-hidden={role ? undefined : true}
  tabindex={0}
  {role}
  data-base-ui-focus-guard=""
></span>
