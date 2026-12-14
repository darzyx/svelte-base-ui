import type {
  Alignment,
  AutoUpdateOptions,
  Boundary,
  Coords,
  Middleware,
  MiddlewareData,
  MiddlewareState,
  Padding,
  Placement,
  Rect,
  Side,
  Strategy,
  VirtualElement,
} from '@floating-ui/dom';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { PopupTriggerMap } from '../utils/popups/popupTriggerMap.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';

export interface FloatingUIOpenChangeDetails {
  open: boolean;
  reason: string;
  nativeEvent: Event | undefined;
  nested: boolean;
  triggerElement: Element | undefined;
}

export type {
  Alignment,
  AutoUpdateOptions,
  Boundary,
  Coords,
  Middleware,
  MiddlewareData,
  MiddlewareState,
  Padding,
  Placement,
  Rect,
  Side,
  Strategy,
  VirtualElement,
};

export type ReferenceType = Element | VirtualElement;

export type Delay = number | Partial<{ open: number; close: number }>;

export type InteractionType = 'mouse' | 'touch' | 'pen' | 'keyboard' | '';

export interface FloatingEvents {
  emit<T extends string>(event: T, data?: any): void;
  on(event: string, handler: (data: any) => void): void;
  off(event: string, handler: (data: any) => void): void;
}

export interface ExtendedElements<RT extends ReferenceType = ReferenceType> {
  reference: RT | null;
  floating: HTMLElement | null;
  domReference: Element | null;
}

export interface ContextData {
  openEvent?: Event | undefined;
  floatingContext?: FloatingContext | undefined;
  insideReactTree?: boolean | undefined;
  __escapeKeyBubbles?: boolean | undefined;
  __outsidePressBubbles?: boolean | undefined;
  [key: string]: any;
}

export interface FloatingContext<RT extends ReferenceType = ReferenceType> {
  x: number;
  y: number;
  placement: Placement;
  strategy: Strategy;
  middlewareData: MiddlewareData;
  isPositioned: boolean;
  open: boolean;
  floatingId: string | undefined;
  nodeId: string | undefined;
  events: FloatingEvents;
  dataRef: { current: ContextData };
  rootStore?: FloatingRootContext | undefined;
  elements: ExtendedElements<RT>;
  onOpenChange: (open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void;
  update: () => void;
}

export interface FloatingRootContext {
  readonly open: boolean;
  readonly transitionStatus: TransitionStatus | undefined;
  readonly domReferenceElement: Element | null;
  readonly referenceElement: ReferenceType | null;
  readonly floatingElement: HTMLElement | null;
  readonly positionReference: ReferenceType | null;
  readonly floatingId: string | undefined;
  readonly context: {
    onOpenChange: ((open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void) | undefined;
    readonly dataRef: { current: ContextData };
    readonly events: FloatingEvents;
    nested: boolean;
    readonly triggerElements: PopupTriggerMap;
  };
  setPositionReference(node: ReferenceType | null): void;
  setReferenceElement(node: ReferenceType | null): void;
  setDomReferenceElement(node: Element | null): void;
  setFloatingElement(node: HTMLElement | null): void;
  resetElements(): void;
  setOpen(open: boolean, eventDetails: BaseUIChangeEventDetails<any>): void;
  dispatchOpenChange(open: boolean, eventDetails: BaseUIChangeEventDetails<any>): void;
  syncOpenEvent(open: boolean, event: Event | undefined): void;
}

export type FloatingRootContextInput = FloatingRootContext | (() => FloatingRootContext);

export interface FloatingNodeType<RT extends ReferenceType = ReferenceType> {
  id: string | undefined;
  parentId: string | null;
  context?: FloatingContext<RT> | undefined;
}

export interface FloatingTreeType<RT extends ReferenceType = ReferenceType> {
  readonly nodes: Array<FloatingNodeType<RT>>;
  readonly events: FloatingEvents;
  addNode(node: FloatingNodeType<RT>): void;
  removeNode(node: FloatingNodeType<RT>): void;
}

export interface ElementProps {
  reference?: Record<string, any> | undefined;
  floating?: Record<string, any> | undefined;
  item?: Record<string, any> | ((props: Record<string, any>) => Record<string, any>) | undefined;
  trigger?: Record<string, any> | undefined;
}

export interface HandleCloseOptions {
  blockPointerEvents?: boolean | undefined;
  getScope?: (() => HTMLElement | SVGSVGElement | null) | undefined;
}

export interface HandleCloseContext {
  x: number | null;
  y: number | null;
  placement: Placement | null;
  elements: Pick<ExtendedElements, 'domReference' | 'floating'>;
  onClose: () => void;
  nodeId?: string | undefined;
  tree?: FloatingTreeType | null | undefined;
  leave?: boolean | undefined;
}

export type HandleCloseContextBase = Omit<HandleCloseContext, 'onClose' | 'tree' | 'x' | 'y'>;

export interface HandleClose {
  (context: HandleCloseContext): (event: MouseEvent) => void;
  __options?: HandleCloseOptions | undefined;
}

export type SafePolygonOptions = HandleCloseOptions;

export type PortalContainer =
  | HTMLElement
  | ShadowRoot
  | null
  | (() => HTMLElement | ShadowRoot | null);

export type InitialFocusProp =
  | boolean
  | HTMLElement
  | null
  | ((openType: InteractionType) => boolean | HTMLElement | null | void)
  | undefined;

export type ReturnFocusProp =
  | boolean
  | HTMLElement
  | null
  | ((closeType: InteractionType) => boolean | HTMLElement | null | void)
  | undefined;
