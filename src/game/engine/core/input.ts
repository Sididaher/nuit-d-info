import { clamp } from "./math";

/** Mouse speed multiplier while the pointer is captured (pointer lock gives raw deltas). */
export const MOUSE_SENSITIVITY = 1.6;

/** New paddle target x from a relative mouse move (pure, tested). */
export function lockedMove(x: number, movementX: number, width: number, sens = MOUSE_SENSITIVITY): number {
  return clamp(x + movementX * sens, 0, width);
}

/**
 * Mouse / keyboard / touch → paddle target and actions.
 * - Moves are read on the WINDOW (not the canvas): the paddle keeps following over the HUD or pop-ups.
 * - On desktop, the first click/Space captures the mouse (Pointer Lock): the real cursor can no
 *   longer leave the game. Losing the capture (Échap, Alt+Tab) pauses the game.
 */
export class Input {
  pointerX: number | null = null;
  left = false;
  right = false;
  locked = false;
  onLockLost: (() => void) | null = null;
  onMute: (() => void) | null = null;
  private launchQueued = false;
  private pauseQueued = false;
  private lockLostAt = -1e9;

  constructor(private target: HTMLElement) {}

  attach(): void {
    window.addEventListener("pointermove", this.onPointer);
    this.target.addEventListener("pointerdown", this.onDown);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("pointerlockchange", this.onLockChange);
  }

  detach(): void {
    window.removeEventListener("pointermove", this.onPointer);
    this.target.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("pointerlockchange", this.onLockChange);
    this.releaseLock();
    this.left = this.right = false;
  }

  /** Captures the mouse (desktop only). Must run inside a user gesture; failures are ignored. */
  requestLock(): void {
    if (this.locked || !this.target.requestPointerLock) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return; // touch screens: absolute control
    try {
      const p = this.target.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      /* not allowed here (iframe, too soon after Échap…) */
    }
  }

  releaseLock(): void {
    if (document.pointerLockElement === this.target) document.exitPointerLock();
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
    if (this.locked) this.pointerX = lockedMove(this.pointerX ?? window.innerWidth / 2, e.movementX, window.innerWidth);
    else this.pointerX = e.clientX;
  };

  private onDown = (e: PointerEvent): void => {
    if (!this.locked) this.pointerX = e.clientX;
    this.launchQueued = true;
    this.requestLock();
    e.preventDefault();
  };

  private onLockChange = (): void => {
    const was = this.locked;
    this.locked = document.pointerLockElement === this.target;
    if (was && !this.locked) {
      this.lockLostAt = performance.now();
      this.pauseQueued = false; // the Échap that released the mouse must not also un-pause
      this.onLockLost?.();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "q" || k === "Q") { this.left = true; this.pointerX = null; e.preventDefault(); }
    else if (k === "ArrowRight" || k === "d" || k === "D") { this.right = true; this.pointerX = null; e.preventDefault(); }
    else if (k === " ") { this.launchQueued = true; this.requestLock(); e.preventDefault(); }
    else if (k === "Escape" || k === "p" || k === "P") {
      if (performance.now() - this.lockLostAt > 400) this.pauseQueued = true;
    } else if (k === "m" || k === "M") this.onMute?.();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "q" || k === "Q") this.left = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") this.right = false;
  };
}
