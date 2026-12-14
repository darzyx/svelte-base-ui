<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLProps } from '../../types/index.js';
  import {
    setLabelableContext,
    useLabelableContext,
  } from './LabelableContext.svelte.js';

  export interface LabelableProviderProps {
    initialControlId?: string | null | undefined;
    children?: Snippet | undefined;
  }

  let { initialControlId, children }: LabelableProviderProps = $props();

  const defaultId = $props.id();
  const parent = useLabelableContext();

  let controlIdState = $state<string | null | undefined>(
    untrack(() => (initialControlId !== undefined ? initialControlId : defaultId)),
  );
  let labelId = $state<string | undefined>(undefined);
  let messageIds = $state<string[]>([]);

  const registrations = new Map<symbol, string | null>();

  function registerControlId(source: symbol, nextId: string | null | undefined): void {
    untrack(() => {
      if (nextId === undefined) {
        registrations.delete(source);
      } else {
        registrations.set(source, nextId);
      }

      if (registrations.size === 0) {
        return;
      }

      let nextControlId: string | null | undefined;
      for (const id of registrations.values()) {
        if (id === controlIdState) {
          return;
        }
        if (nextControlId === undefined) {
          nextControlId = id;
        }
      }
      controlIdState = nextControlId;
    });
  }

  function resetControlId(): void {
    untrack(() => {
      if (registrations.size === 0) {
        controlIdState = defaultId;
      }
    });
  }

  function getDescriptionProps(externalProps: HTMLProps = {}): HTMLProps {
    const existing = externalProps['aria-describedby'];
    const ids = existing ? String(existing).split(' ').filter(Boolean) : [];
    ids.push(...parent.messageIds, ...messageIds);

    return {
      ...externalProps,
      'aria-describedby': Array.from(new Set(ids)).join(' ') || undefined,
    };
  }

  setLabelableContext({
    get controlId() {
      return controlIdState === undefined ? defaultId : controlIdState;
    },
    registerControlId,
    resetControlId,
    get labelId() {
      return labelId;
    },
    setLabelId(id) {
      labelId = id;
    },
    get messageIds() {
      return messageIds;
    },
    setMessageIds(updater) {
      untrack(() => {
        const next = updater(messageIds);
        if (next !== messageIds) {
          messageIds = next;
        }
      });
    },
    getDescriptionProps,
  });
</script>

{@render children?.()}
