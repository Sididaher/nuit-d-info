"use client";

import { useRef, useState } from "react";
import { INFECT_EVENT } from "@/game/react/constants";
import { useHud } from "@/game/store/hudStore";

const LABELS = ["Ne cliquez pas ici", "…vraiment pas", "Dernier avertissement"];

/** 3D arcade button: tilts toward the cursor, gets nervous, then breaks the site. */
export default function BigButton() {
  const stage = useRef<HTMLDivElement>(null);
  const [nerves, setNerves] = useState(0);
  const story = useHud((s) => s.story);
  const pressed = story !== "calm";

  const onMove = (e: React.PointerEvent) => {
    const el = stage.current;
    if (!el || pressed) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    el.style.setProperty("--rx", `${(-dy * 14).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(dx * 14).toFixed(2)}deg`);
  };

  const onLeave = () => {
    stage.current?.style.setProperty("--rx", "0deg");
    stage.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      ref={stage}
      className={`btn3d-stage${pressed ? " is-pressed" : ""}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerEnter={() => setNerves((n) => Math.min(n + 1, LABELS.length - 1))}
    >
      <span className="btn3d-ring" aria-hidden="true" />
      <span className="btn3d-ring r2" aria-hidden="true" />
      <button
        type="button"
        className="btn3d"
        disabled={pressed}
        onClick={() => window.dispatchEvent(new Event(INFECT_EVENT))}
      >
        <span className="btn3d-top">
          <span className="btn3d-label">{LABELS[nerves]}</span>
        </span>
      </button>
      <span className="btn3d-note">{pressed ? "Vous avez cliqué." : "(sérieusement)"}</span>
    </div>
  );
}
