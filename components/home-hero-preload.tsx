"use client";

import { preload } from "react-dom";

export function HomeHeroPreload() {
  // React's resource hint is emitted once by the server renderer and reused by CSS.
  preload("/brand/raw-terrain.webp", { as: "image", type: "image/webp", fetchPriority: "high" });
  return null;
}
