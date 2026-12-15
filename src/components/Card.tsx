import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A titled panel of a page: the profile, keep-in-touch, timeline, QR and insights cards. */
export function Card({
  title,
  icon,
  action,
  children,
  className,
  tone = "plain",
  id,
}: {
  title?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "plain" | "accent";
  id?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        "rounded-3xl border p-5 sm:p-6",
        tone === "accent" ? "border-accent/40 bg-accent-soft/40" : "border-line bg-card",
        className,
      )}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={headingId} className="flex items-center gap-2.5 text-lg font-semibold">
            {icon ? (
              <span aria-hidden="true" className="text-accent [&>svg]:size-5">
                {icon}
              </span>
            ) : null}
            {title}
          </h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}
