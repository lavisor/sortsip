/**
 * Serialises UI animations and blocks input while one is running, which is
 * what prevents accidental double moves during a pour.
 */
export class AnimationController {
  private busyUntil = 0;
  private reducedMotion: boolean;

  constructor() {
    this.reducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  get isBusy(): boolean {
    return performance.now() < this.busyUntil;
  }

  /** Locks input for `ms` (shortened when the user prefers reduced motion). */
  lock(ms: number): Promise<void> {
    const duration = this.reducedMotion ? Math.min(ms, 60) : ms;
    this.busyUntil = performance.now() + duration;
    return new Promise((resolve) => setTimeout(resolve, duration));
  }

  /** Restarts a CSS animation class on an element. */
  flash(el: Element, className: string, ms: number): void {
    el.classList.remove(className);
    // Force reflow so the animation can replay.
    void (el as HTMLElement).offsetWidth;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), ms);
  }
}
