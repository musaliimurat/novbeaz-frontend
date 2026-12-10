/**
 * Minimal promise-based mutex. Used so that many parallel 401 responses
 * trigger exactly one token refresh.
 */
export class Mutex {
  private current: Promise<void> | null = null;

  isLocked(): boolean {
    return this.current !== null;
  }

  async acquire(): Promise<() => void> {
    while (this.current) {
      await this.current;
    }
    let release: () => void = () => undefined;
    this.current = new Promise<void>((resolve) => {
      release = () => {
        this.current = null;
        resolve();
      };
    });
    return release;
  }

  async waitForUnlock(): Promise<void> {
    while (this.current) {
      await this.current;
    }
  }
}
