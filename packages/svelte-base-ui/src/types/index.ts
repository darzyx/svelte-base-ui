import type { Snippet } from 'svelte';
import type {
  ClassValue,
  SvelteHTMLElements,
  HTMLAttributes,
} from 'svelte/elements';
import type {
  BaseUIChangeEventDetails,
  BaseUIGenericEventDetails,
  BaseUIHighlightEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import type { StyleProperties, StyleValue, ClassProp, StyleProp } from '../utils/style.js';

export type {
  BaseUIChangeEventDetails,
  BaseUIGenericEventDetails,
  BaseUIHighlightEventDetails,
  ClassValue,
  StyleProperties,
  StyleValue,
  ClassProp,
  StyleProp,
};

export type Orientation = 'horizontal' | 'vertical';

export type BaseUIEvent<E extends Event = Event> = E & {
  preventBaseUIHandler: () => void;
  readonly baseUIHandlerPrevented?: boolean | undefined;
};

type EventHandler<E extends Event = Event> = (event: BaseUIEvent<E>) => void;

export type WithBaseUIEvent<T> = {
  [K in keyof T]: K extends `on${string}`
    ? T[K] extends ((event: infer E, ...args: infer Rest) => infer R) | null | undefined
      ? E extends Event
        ? ((event: BaseUIEvent<E>, ...args: Rest) => R) | null | undefined
        : T[K]
      : T[K]
    : T[K];
};

export type HTMLProps<T extends EventTarget = HTMLElement> = WithBaseUIEvent<
  Omit<HTMLAttributes<T>, 'class' | 'style'>
> & {
  class?: ClassValue | undefined;
  style?: StyleValue | undefined;
};

export type ElementTagName = Extract<keyof SvelteHTMLElements, string>;

export type ElementPropsOf<Tag extends ElementTagName> = WithBaseUIEvent<
  Omit<SvelteHTMLElements[Tag], 'class' | 'style' | 'children'>
> & {
  class?: ClassValue | undefined;
  style?: StyleValue | undefined;
};

type TagSpecificProps<Tag extends ElementTagName> = Pick<
  SvelteHTMLElements[Tag],
  Exclude<
    keyof SvelteHTMLElements[Tag],
    keyof HTMLAttributes<any> | (Tag extends 'button' | 'fieldset' ? 'disabled' | 'value' | 'name' | 'form' : never)
  >
>;

export type RenderPropsOf<Tag extends ElementTagName> = TagSpecificProps<Tag> & {
  [key: string]: any;
  [key: symbol]: any;
  class?: string | undefined;
  style?: string | undefined;
};

export type RenderSnippet<Props = Record<string, any>, State = Record<string, any>> = Snippet<
  [props: Props, state: State]
>;

export type BaseUIComponentProps<
  Tag extends ElementTagName,
  State extends Record<string, any> = Record<string, any>,
  RenderedElement extends Element = HTMLElement,
> = Omit<ElementPropsOf<Tag>, 'class' | 'style'> & {
  /**
   * Custom render snippet to replace the default HTML element.
   * Spread `props` onto the rendered element to wire attributes, events, refs, and attachments.
   */
  render?: RenderSnippet<RenderPropsOf<Tag>, State> | undefined;
  /**
   * CSS class applied to the element, or a function that returns a class based on the component's state.
   */
  class?: ClassProp<State> | undefined;
  /**
   * Inline styles applied to the element, or a function that returns styles based on the component's state.
   */
  style?: StyleProp<State> | undefined;
  /**
   * Bindable reference to the rendered DOM element.
   */
  ref?: RenderedElement | null | undefined;
  /**
   * Default children snippet.
   */
  children?: Snippet | undefined;
};

export type { EventHandler };
