"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SITE, type SiteInfo } from "@/lib/siteInfo";

/** Dionna's business details and policy wording for components in the
 *  browser, handed down from the root layout (see lib/siteSettings.ts). */
const Ctx = createContext<SiteInfo>(DEFAULT_SITE);

export function SiteInfoProvider({
  value,
  children,
}: {
  value: SiteInfo;
  children: ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSite = () => useContext(Ctx);
