import type { Snippet } from 'svelte';

export type PortalContainer = HTMLElement | ShadowRoot | null | undefined;

export interface PortalProps {
  container?: PortalContainer;
  ref?: HTMLDivElement | null | undefined;
  children?: Snippet | undefined;
  [key: string]: any;
}
