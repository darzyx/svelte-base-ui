export type Cleanup = () => void;

export function mergeCleanups(...cleanups: Array<Cleanup | undefined | null | void>): Cleanup {
  return () => {
    for (let i = cleanups.length - 1; i >= 0; i -= 1) {
      cleanups[i]?.();
    }
  };
}
