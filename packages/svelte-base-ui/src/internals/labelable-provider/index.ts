export { default as LabelableProvider } from './LabelableProvider.svelte';
export type { LabelableProviderProps } from './types.js';
export {
  setLabelableContext,
  useLabelableContext,
  createLabelableId,
  type LabelableContextValue,
} from './LabelableContext.svelte.js';
export {
  createAriaLabelledBy,
  type CreateAriaLabelledByParameters,
} from './createAriaLabelledBy.svelte.js';
