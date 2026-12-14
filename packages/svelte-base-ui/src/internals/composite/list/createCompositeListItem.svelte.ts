import { untrack } from 'svelte';
import { createAttachmentKey, type Attachment } from 'svelte/attachments';
import {
  useCompositeListContext,
  type CompositeListRefObject,
} from './CompositeListContext.svelte.js';

export interface CreateCompositeListItemParameters<Metadata = any> {
  /**
   * Whether to guess the initial index from render order, avoiding a corrective update after mount
   * for flat lists.
   * @default false
   */
  guess?: (() => boolean | undefined) | boolean | undefined;
  index?: (() => number | undefined) | number | undefined;
  label?: (() => string | null | undefined) | string | null | undefined;
  /**
   * Metadata published with the item.
   */
  metadata?: (() => Metadata | undefined) | Metadata | undefined;
  /**
   * Reference to the element whose `textContent` provides the item's label when `label` is not set.
   */
  textRef?:
    | (() => CompositeListRefObject<HTMLElement | null> | undefined)
    | CompositeListRefObject<HTMLElement | null>
    | undefined;
}

export interface CreateCompositeListItemReturnValue {
  /**
   * Stable Svelte 5 attachment to place on the item element (`{@attach item.attachment}`).
   */
  readonly attachment: Attachment<HTMLElement>;
  /**
   * Symbol attachment key for merging with `mergeProps`.
   */
  readonly attachmentKey: symbol;
  /**
   * Returns a props object containing the stable Symbol attachment key.
   */
  getProps: () => Record<PropertyKey, any>;
  /**
   * Resolved index of the item in the parent `CompositeList`.
   */
  readonly index: number;
}

function resolveMaybeGetter<T>(value: T | (() => T)): T {
  return typeof value === 'function' ? (value as () => T)() : value;
}

/**
 * Used to register a list item and its index (DOM position) in the `CompositeList`.
 */
export function createCompositeListItem<Metadata = any>(
  params: CreateCompositeListItemParameters<Metadata> = {},
): CreateCompositeListItemReturnValue {
  const { register, unregister, subscribeMapChange, nextIndexRef } =
    useCompositeListContext<Metadata>();

  const getExternalIndex = () => resolveMaybeGetter(params.index);
  const getLabel = () => resolveMaybeGetter(params.label);
  const getMetadata = () => resolveMaybeGetter(params.metadata);
  const getTextRef = () => resolveMaybeGetter(params.textRef);

  const initialExternalIndex = untrack(getExternalIndex);
  const initialGuess = untrack(() => resolveMaybeGetter(params.guess));

  // Guess the index from the render order. This avoids a corrective update after mount for
  // flat lists rendered in DOM order; when the guess is wrong (grouped or out-of-order
  // rendering), the commit flush corrects it.
  let internalIndex = $state<number>(
    initialExternalIndex == null && initialGuess ? nextIndexRef.current++ : -1,
  );

  const index = $derived(getExternalIndex() ?? internalIndex);

  let componentNode: Element | null = null;
  const attachmentKey = createAttachmentKey();

  const attachment: Attachment<HTMLElement> = (node) => {
    componentNode = node;

    $effect(() => {
      const currentExternalIndex = getExternalIndex();
      const currentLabel = getLabel();
      const currentMetadata = getMetadata();
      const currentTextRef = getTextRef();

      untrack(() => {
        register(node, {
          metadata: currentMetadata ?? null,
          index: currentExternalIndex ?? null,
          label: currentLabel,
          textRef: currentTextRef,
        });
      });

      return () => {
        untrack(() => {
          unregister(node);
        });
      };
    });

    return () => {
      if (componentNode === node) {
        componentNode = null;
      }
    };
  };

  $effect(() => {
    const currentExternalIndex = getExternalIndex();
    if (currentExternalIndex != null) {
      return undefined;
    }

    return untrack(() =>
      subscribeMapChange((nextMap) => {
        const nextIndex = componentNode ? nextMap.get(componentNode)?.index : null;
        if (nextIndex != null) {
          internalIndex = nextIndex;
        }
      }),
    );
  });

  function getProps(): Record<PropertyKey, any> {
    return {
      [attachmentKey]: attachment,
    };
  }

  return {
    attachment,
    attachmentKey,
    getProps,
    get index() {
      return index;
    },
  };
}
