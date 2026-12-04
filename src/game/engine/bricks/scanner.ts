import type { Brick, BrickType, Rect } from "../types";
import { BEHAVIORS } from "./behaviors";
import { levelOf } from "../levels";

export const AUTO_SELECTOR = "nav, header, h1, h2, h3, p, img, button, a, input, li, figure, [data-brick]";

const TYPE_BY_TAG: Record<string, BrickType> = {
  P: "text", LI: "text",
  H1: "heading", H2: "heading", H3: "heading",
  IMG: "image", FIGURE: "image",
  BUTTON: "button", A: "link",
  NAV: "nav", HEADER: "nav",
  INPUT: "input",
};

const MIN_W = 24;
const MIN_H = 12;
const FALLBACK_COLOR = "#ff4d2e";

export interface ScanOptions {
  root: ParentNode;
  viewport: { w: number; h: number };
  /** Bricks must sit above this y (keeps room for the paddle). */
  maxBottom: number;
  startId: number;
}

function toRect(r: DOMRect): Rect {
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

function isTransparent(c: string): boolean {
  return !c || c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);
}

/** Reads the DOM once (batched reads, no writes) and returns bricks for the current viewport. */
export function scanBricks({ root, viewport, maxBottom, startId }: ScanOptions): Brick[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(AUTO_SELECTOR)).filter(
    (el) => !el.closest("[data-game-ui]") && !el.closest("[data-brick-ignore]"),
  );
  const candidates = new Set(all);

  // Prefer leaves: drop a container when it holds another candidate, unless it opts in with data-brick.
  const leaves = all.filter((el) => {
    if (el.hasAttribute("data-brick")) return true;
    for (const other of candidates) if (other !== el && el.contains(other)) return false;
    return true;
  });

  const bricks: Brick[] = [];
  let id = startId;
  for (const el of leaves) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
    const rect = toRect(el.getBoundingClientRect());
    if (rect.w < MIN_W || rect.h < MIN_H) continue;
    if (rect.y < 0 || rect.x < 0 || rect.x + rect.w > viewport.w || rect.y + rect.h > maxBottom) continue;

    const forced = el.dataset.brickType as BrickType | undefined;
    const type: BrickType = forced && forced in BEHAVIORS ? forced : TYPE_BY_TAG[el.tagName] ?? "text";
    const def = BEHAVIORS[type].defaults;
    const hp = Number(el.dataset.hp) > 0 ? Number(el.dataset.hp) : def.hp;
    const color = !isTransparent(cs.backgroundColor) ? cs.backgroundColor : cs.color || FALLBACK_COLOR;
    const groupEl = el.closest<HTMLElement>("[data-group]");
    const levelEl = el.closest<HTMLElement>("[data-level]");
    bricks.push({
      id: id++, el, rect, type, hp, maxHp: hp, points: def.points, alive: true, color,
      data: {
        fontSize: parseFloat(cs.fontSize) || 16,
        group: groupEl?.dataset.group,
        weak: el.dataset.weak,
        weakDmg: Number(el.dataset.weakDmg) || undefined,
        label: el.dataset.label,
        trap: el.dataset.trap,
        level: levelOf(type, levelEl?.dataset.level),
        log: el.closest<HTMLElement>("[data-log]")?.dataset.log,
      },
    });
  }
  return bricks;
}
