export { getWindow as ownerWindow } from '@floating-ui/utils/dom';

export function ownerDocument(node: Node | null | undefined): Document {
  return node?.ownerDocument || document;
}
