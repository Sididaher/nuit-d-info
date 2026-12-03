export const STEP = 1 / 120; // fixed physics timestep (s)
const MAX_STEPS = 5;

/** Fixed-timestep loop driven by requestAnimationFrame. */
export class Loop {
  private raf = 0;
  private last = 0;
  private acc = 0;
  private running = false;

  constructor(
    private update: (dt: number) => void,
    private render: () => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    this.acc += Math.min((now - this.last) / 1000, STEP * MAX_STEPS);
    this.last = now;
    let steps = 0;
    while (this.acc >= STEP && steps < MAX_STEPS) {
      this.update(STEP);
      this.acc -= STEP;
      steps++;
    }
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };
}
