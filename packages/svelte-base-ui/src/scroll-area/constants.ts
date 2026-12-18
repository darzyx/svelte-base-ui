export const SCROLL_TIMEOUT = 500;
export const MIN_THUMB_SIZE = 16;

export const DISABLE_SCROLLBAR_CLASS = 'base-ui-disable-scrollbar';
export const SCROLL_AREA_CONTENT_CLASS = 'base-ui-scroll-area-content';

// `::-webkit-scrollbar` is limited to browsers without `scrollbar-width` support. In WebKit,
// an element styled by that pseudo-element restyles its entire subtree whenever one of its
// inherited custom properties changes, such as the Scroll Area overflow variables.
export const DISABLE_SCROLLBAR_CSS = `.${DISABLE_SCROLLBAR_CLASS}{scrollbar-width:none}@supports not (scrollbar-width:none){.${DISABLE_SCROLLBAR_CLASS}::-webkit-scrollbar{display:none}}`;

// `<ScrollArea.Viewport>` can't register its overflow variables as non-inheriting in WebKit,
// so each scroll update would restyle every element in the scroll area. Resetting them on
// `<ScrollArea.Content>` ends the inheritance there. `initial` leaves them unset inside the
// content, so `var()` fallbacks still apply, as they do for a nested Scroll Area before it
// hydrates. The query mirrors `platform.engine.webkit`, and the layer lets any unlayered
// declaration (such as `inherit`) override the reset.
export const SCROLL_AREA_CONTENT_CSS = `@supports (-webkit-backdrop-filter:none){@layer{.${SCROLL_AREA_CONTENT_CLASS}{--scroll-area-overflow-x-start:initial;--scroll-area-overflow-x-end:initial;--scroll-area-overflow-y-start:initial;--scroll-area-overflow-y-end:initial}}}`;

export const SCROLL_AREA_STYLE_TEXT = DISABLE_SCROLLBAR_CSS + SCROLL_AREA_CONTENT_CSS;
