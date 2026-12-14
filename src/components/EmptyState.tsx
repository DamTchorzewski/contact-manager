import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  body: string;
  icon: ReactNode;
  children?: ReactNode;
}

/** The card shown where a list has nothing yet: what is missing and what to do about it. */
export function EmptyState({ title, body, icon, children }: EmptyStateProps) {
  return (
    <section className="relative mx-auto mt-8 max-w-xl rounded-2xl border border-line bg-card p-8 text-center shadow-[0_1px_0_var(--line),0_12px_32px_-20px_rgb(0_0_0/0.35)]">
      <div
        aria-hidden="true"
        className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-accent-soft text-accent"
      >
        {icon}
      </div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{body}</p>
      {children ? <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div> : null}
    </section>
  );
}
