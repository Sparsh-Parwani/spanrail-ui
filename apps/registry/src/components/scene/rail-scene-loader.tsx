"use client";

import dynamic from "next/dynamic";

/** three.js loads only on pages that render this, and never on the server. */
const RailScene = dynamic(() => import("./rail-scene"), { ssr: false });

export function RailSceneLoader() {
  return <RailScene />;
}
