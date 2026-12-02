"use client";

import { ReactNode } from "react";
import { ScreenShell } from "@/components/ScreenShell";

export function ClientStubPage({
  title,
  description,
  children,
  header,
  actions,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  header?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <>
      {header}
      <ScreenShell title={title} description={description} actions={actions}>
        {children}
      </ScreenShell>
    </>
  );
}