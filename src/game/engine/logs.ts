import type { BrickType } from "./types";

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
