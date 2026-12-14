<script lang="ts">
  import { FloatingTree } from '../../index.js';
  import ListNavigationNestedMenu from './ListNavigationNestedMenu.svelte';
  import ListNavigationNestedMenuItem from './ListNavigationNestedMenuItem.svelte';

  interface Props {
    variant?: 'nested' | 'horizontal';
  }

  let { variant = 'nested' }: Props = $props();
</script>

<FloatingTree>
  {#if variant === 'nested'}
    <ListNavigationNestedMenu label="Edit">
      <ListNavigationNestedMenuItem label="Undo" />
      <ListNavigationNestedMenuItem label="Redo" />
      <ListNavigationNestedMenuItem label="Cut" disabled />
      <ListNavigationNestedMenu label="Copy as" keepMounted>
        <ListNavigationNestedMenuItem label="Text" />
        <ListNavigationNestedMenuItem label="Video" />
        <ListNavigationNestedMenu label="Image" keepMounted grid orientation="horizontal">
          <div role="row" style="display: contents;">
            <ListNavigationNestedMenuItem label=".png" />
            <ListNavigationNestedMenuItem label=".jpg" />
          </div>
          <div role="row" style="display: contents;">
            <ListNavigationNestedMenuItem label=".svg" />
            <ListNavigationNestedMenuItem label=".gif" />
          </div>
        </ListNavigationNestedMenu>
        <ListNavigationNestedMenuItem label="Audio" />
      </ListNavigationNestedMenu>
      <ListNavigationNestedMenu label="Share">
        <ListNavigationNestedMenuItem label="Mail" />
        <ListNavigationNestedMenuItem label="Instagram" />
      </ListNavigationNestedMenu>
    </ListNavigationNestedMenu>
  {:else}
    <ListNavigationNestedMenu label="Edit" orientation="horizontal">
      <ListNavigationNestedMenuItem label="Undo" />
      <ListNavigationNestedMenuItem label="Redo" />
      <ListNavigationNestedMenuItem label="Cut" disabled />
      <ListNavigationNestedMenu label="Copy as" keepMounted>
        <ListNavigationNestedMenuItem label="Text" />
        <ListNavigationNestedMenuItem label="Video" />
        <ListNavigationNestedMenu label="Image" keepMounted grid>
          <div role="row" style="display: contents;">
            <ListNavigationNestedMenuItem label=".png" />
            <ListNavigationNestedMenuItem label=".jpg" />
          </div>
          <div role="row" style="display: contents;">
            <ListNavigationNestedMenuItem label=".svg" />
            <ListNavigationNestedMenuItem label=".gif" />
          </div>
        </ListNavigationNestedMenu>
        <ListNavigationNestedMenuItem label="Audio" />
      </ListNavigationNestedMenu>
      <ListNavigationNestedMenu label="Share">
        <ListNavigationNestedMenuItem label="Mail" />
        <ListNavigationNestedMenuItem label="Instagram" />
      </ListNavigationNestedMenu>
    </ListNavigationNestedMenu>
  {/if}
</FloatingTree>
