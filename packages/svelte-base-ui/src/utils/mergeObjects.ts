export function mergeObjects<
  A extends Record<string, any> | undefined,
  B extends Record<string, any> | undefined,
>(a: A, b: B): (A extends undefined ? {} : A) & (B extends undefined ? {} : B) {
  if (a && !b) {
    return a as any;
  }
  if (!a && b) {
    return b as any;
  }
  if (a || b) {
    return { ...a, ...b } as any;
  }
  return undefined as any;
}
