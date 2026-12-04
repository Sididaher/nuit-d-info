import type { BrickType } from "./types";

/** Level plan shown to the player. Level 4 is the final boss (engine-made, not scanned). */
export const LEVELS = [
  { n: 1, name: "Contenu & publicités", short: "Contenu" },
  { n: 2, name: "Cookies & boutons", short: "Cookies" },
  { n: 3, name: "Newsletter & pop-ups", short: "Newsletter" },
  { n: 4, name: "Boss final : « Êtes-vous sûr ? »", short: "Boss final" },
] as const;

export const FINAL_LEVEL = LEVELS.length;

/** Level of a scanned element: explicit data-level, else interactive elements come in level 2. */
export function levelOf(type: BrickType, attr?: string): number {
  const n = Number(attr);
  if (Number.isInteger(n) && n >= 1 && n < FINAL_LEVEL) return n;
  return type === "button" || type === "link" || type === "input" ? 2 : 1;
}

/** Smallest waiting level above `current`, or null when every scanned level is done. */
export function nextLevel(waiting: number[], current: number): number | null {
  let best: number | null = null;
  for (const l of waiting) if (l > current && (best === null || l < best)) best = l;
  return best;
}

const TAG_LOG: Partial<Record<BrickType, string>> = {
  heading: "Titre démoli",
  image: "Image pulvérisée",
  nav: "Menu de navigation rasé",
  link: "Lien coupé : nouvelle balle",
  input: "Champ de saisie effacé",
  button: "Bouton attrapé",
};

/** Console message for a broken page element (paragraphs stay silent to avoid spam). */
export function logForType(type: BrickType, tag: string): string | null {
  const t = TAG_LOG[type];
  return t ? `${t} <${tag.toLowerCase()}>` : null;
}
