import type { Attachment } from 'svelte/attachments';
import { platform } from '../../utils/platform/index.js';
import { Timeout } from '../../utils/timeout.svelte.js';

// Word Joiner is invisible and zero-width, so it forces a text mutation without shifting layout.
const LIVE_REGION_MARKER = '\u2060';
// Safari VoiceOver needed roughly 200ms to reliably notice the initial polite live-region change.
export const INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY = 200;

function findLastTextNode(root: HTMLElement): Text | null {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let lastTextNode: Text | null = null;

  while (walker.nextNode()) {
    const textNode = walker.currentNode as Text;
    if (textNode.nodeValue !== '') {
      lastTextNode = textNode;
    }
  }

  return lastTextNode;
}

/**
 * Forces a zero-width text mutation on initial mount so screen readers reliably announce polite
 * live-region content that is already present on mount, then strips the marker after 200ms.
 * Skipped on iOS where VoiceOver announces the initial text without needing a mutation.
 */
export function createInitialLiveRegionTextMutation(
  getPresent: () => boolean = () => true,
): Attachment<HTMLElement> {
  const timeout = new Timeout();

  return (node) => {
    $effect(() => {
      const present = getPresent();
      if (!present || platform.os.ios) {
        return;
      }

      const textNode = findLastTextNode(node);
      if (textNode == null) {
        return;
      }

      const originalValue = textNode.data;
      const markedValue = `${originalValue}${LIVE_REGION_MARKER}`;
      textNode.nodeValue = markedValue;

      timeout.start(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY, () => {
        if (textNode.nodeValue === markedValue) {
          textNode.nodeValue = originalValue;
        }
      });

      return () => {
        timeout.clear();
        if (textNode.nodeValue === markedValue) {
          textNode.nodeValue = originalValue;
        }
      };
    });
  };
}
