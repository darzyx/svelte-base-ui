export class TimeoutManager {
  private ids: Map<string, ReturnType<typeof setTimeout>> = new Map();

  start = (key: string, delay: number, fn: () => void): void => {
    this.clear(key);
    const id = setTimeout(() => {
      this.ids.delete(key);
      fn();
    }, delay);

    this.ids.set(key, id);
  };

  clear = (key: string): void => {
    const id = this.ids.get(key);
    if (id != null) {
      clearTimeout(id);
      this.ids.delete(key);
    }
  };

  clearAll = (): void => {
    this.ids.forEach((id) => clearTimeout(id));
    this.ids.clear();
  };
}
