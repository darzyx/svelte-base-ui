export { default as DirectionProvider } from './DirectionProvider.svelte';
export type { DirectionProviderProps } from './types.js';
export {
  useDirection,
  type DirectionContextValue,
  type TextDirection,
} from '../internals/direction-context/index.js';
