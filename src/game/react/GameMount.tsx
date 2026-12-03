"use client";

import dynamic from "next/dynamic";

// The game layer never renders on the server.
const CasseSiteRoot = dynamic(() => import("./CasseSiteRoot"), { ssr: false });

export default function GameMount() {
  return <CasseSiteRoot />;
}
