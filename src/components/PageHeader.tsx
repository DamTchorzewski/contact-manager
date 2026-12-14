import type { ReactNode } from "react";

/** The title row of a page: the one `<h1>` and the page's main actions. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-4">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </header>
  );
}
