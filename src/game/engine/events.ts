import type { GameEvent } from "./types";

type Listener = (e: GameEvent) => void;

/** Minimal typed event bus between the engine and the React shell. */
export class EventBus {
  private listeners = new Set<Listener>();

  on(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(e: GameEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  clear(): void {
    this.listeners.clear();
  }
}
