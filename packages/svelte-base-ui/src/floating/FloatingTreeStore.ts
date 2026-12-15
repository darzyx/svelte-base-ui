import type { FloatingEvents, FloatingNodeType, FloatingTreeType, ReferenceType } from './types.js';
import { createEventEmitter } from './utils/createEventEmitter.js';

export class FloatingTreeStore<
  RT extends ReferenceType = ReferenceType,
> implements FloatingTreeType<RT> {
  readonly nodes: Array<FloatingNodeType<RT>> = [];
  readonly events: FloatingEvents = createEventEmitter();

  addNode(node: FloatingNodeType<RT>): void {
    const index = this.nodes.indexOf(node);
    if (index === -1) {
      this.nodes.push(node);
    }
  }

  removeNode(node: FloatingNodeType<RT>): void {
    const index = this.nodes.indexOf(node);
    if (index !== -1) {
      this.nodes.splice(index, 1);
    }
  }
}
