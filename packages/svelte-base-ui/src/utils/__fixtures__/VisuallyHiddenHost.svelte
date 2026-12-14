<script lang="ts">
  import { visuallyHidden } from '../visuallyHidden.js';
  import { serializeStyle } from '../style.js';

  interface Props {
    scrollerDirection: 'ltr' | 'rtl';
    contentDirection: 'ltr' | 'rtl';
  }

  let { scrollerDirection, contentDirection }: Props = $props();
</script>

<div
  data-testid="scroller"
  dir={scrollerDirection}
  style="width: 100px; height: 100px; overflow: auto;"
>
  <div dir={contentDirection} style="transform: translateY(20px);">
    <input type="radio" style={serializeStyle(visuallyHidden)} />
  </div>
</div>
