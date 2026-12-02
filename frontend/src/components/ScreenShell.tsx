import { ReactNode } from "react";

interface ScreenShellProps {
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
}

export function ScreenShell({
  title,
  description,
  children,
  actions,
}: ScreenShellProps) {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        {children ?? (
          <p className="text-sm text-zinc-500">UI placeholder — wire to API.</p>
        )}
      </div>
    </div>
  );
}