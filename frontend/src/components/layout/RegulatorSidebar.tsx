"use client";

import { AppSidebar, type AppSidebarProps } from "./AppSidebar";

export function RegulatorSidebar(props: Omit<AppSidebarProps, "variant">) {
  return <AppSidebar variant="regulator" {...props} />;
}
