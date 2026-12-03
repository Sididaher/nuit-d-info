/** Mouse / keyboard / touch → paddle target and actions. */
export class Input {
  pointerX: number | null = null;
  left = false;
  right = false;
  private launchQueued = false;
  private pauseQueued = false;

  constructor(private target: HTMLElement) {}

  attach(): void {
    this.target.addEventListener("pointermove", this.onPointer);
    this.target.addEventListener("pointerdown", this.onDown);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
  }

  detach(): void {
    this.target.removeEventListener("pointermove", this.onPointer);
    this.target.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }

  queueLaunch(): void {
    this.launchQueued = true;
  }

  consumeLaunch(): boolean {
    const v = this.launchQueued;
    this.launchQueued = false;
    return v;
  }

  consumePause(): boolean {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  private onPointer = (e: PointerEvent): void => {
    this.pointerX = e.clientX;
  };

  private onDown = (e: PointerEvent): void => {
    this.pointerX = e.clientX;
    this.launchQueued = true;
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "ArrowLeft") { this.left = true; this.pointerX = null; e.preventDefault(); }
    else if (e.key === "ArrowRight") { this.right = true; this.pointerX = null; e.preventDefault(); }
    else if (e.key === " ") { this.launchQueued = true; e.preventDefault(); }
    else if (e.key === "Escape") { this.pauseQueued = true; }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === "ArrowLeft") this.left = false;
    else if (e.key === "ArrowRight") this.right = false;
  };
}
