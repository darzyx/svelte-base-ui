import type { Snippet } from 'svelte';
import type { TextDirection } from '../internals/direction-context/index.js';

export interface DirectionProviderProps {
  direction?: TextDirection | undefined;
  children?: Snippet | undefined;
}
