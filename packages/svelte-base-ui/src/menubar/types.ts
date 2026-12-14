import type { Snippet } from 'svelte';
import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export interface MenubarState {
  orientation: Orientation;
  modal: boolean;
  hasSubmenuOpen: boolean;
}

export interface MenubarProps extends BaseUIComponentProps<'div', MenubarState> {
  modal?: boolean | undefined;
  disabled?: boolean | undefined;
  orientation?: Orientation | undefined;
  loopFocus?: boolean | undefined;
  children?: Snippet | undefined;
}
