"use client";

import { AppSidebar, type AppSidebarProps } from "./AppSidebar";

export function WorkspaceSidebar(props: Omit<AppSidebarProps, "variant">) {
  return <AppSidebar variant="workspace" {...props} />;
}
