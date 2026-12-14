export type Cleanup = () => void;

export function mergeCleanups(...cleanups: Array<Cleanup | false | undefined | null | void>): Cleanup {
  return () => {
    for (let i = cleanups.length - 1; i >= 0; i -= 1) {
      const cleanup = cleanups[i];
      if (typeof cleanup === 'function') {
        cleanup();
      }
    }
  };
}
