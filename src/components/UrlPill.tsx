"use client";

import { useHud } from "@/game/store/hudStore";

/** Address bar text follows the story, like the storyboard frames. */
export default function UrlPill() {
  const story = useHud((s) => s.story);
  const url = story === "calm" ? "codepulse.app" : "codepulse.app/?infected";
  return <span className={`url${story === "calm" ? "" : " is-bad"}`}>{url}</span>;
}
