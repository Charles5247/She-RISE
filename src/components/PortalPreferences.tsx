"use client";

import { usePathname } from "next/navigation";
import { AppPreferences } from "./AppPreferences";

export function PortalPreferences() {
  const pathname = usePathname();
  return pathname === "/" ? null : <AppPreferences />;
}
