"use client";

import { INFECT_EVENT } from "./constants";

export default function TriggerLink() {
  return (
    <a
      href="#"
      className="cs-trigger"
      data-brick-ignore
      onClick={(e) => {
        e.preventDefault();
        window.dispatchEvent(new Event(INFECT_EVENT));
      }}
    >
      Ne cliquez pas ici
    </a>
  );
}
