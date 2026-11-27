"use client";

import { useEffect } from "react";
import { watchTheme } from "@/lib/theme";

/** Keeps the page's theme and the address-bar colour right after React has taken over. Draws nothing. */
export function ThemeSync() {
  useEffect(() => watchTheme(), []);
  return null;
}
