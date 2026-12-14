<script lang="ts">
  import { ScrollArea } from '../index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { CSPProvider } from '../../csp-provider/index.js';

  let {
    direction = 'ltr',
    nonce,
    viewportStyle,
  }: {
    direction?: 'ltr' | 'rtl';
    nonce?: string;
    viewportStyle?: string;
  } = $props();
</script>

<CSPProvider {nonce}>
  <DirectionProvider {direction}>
    <ScrollArea.Root data-testid="sa-root">
      <ScrollArea.Viewport data-testid="sa-viewport" style={viewportStyle}>
        <ScrollArea.Content data-testid="sa-content">
          <div style="width: 500px; height: 500px;">Long content</div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal" keepMounted data-testid="sa-bar-x">
        <ScrollArea.Thumb data-testid="sa-thumb-x" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar orientation="vertical" keepMounted data-testid="sa-bar-y">
        <ScrollArea.Thumb data-testid="sa-thumb-y" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
</CSPProvider>
