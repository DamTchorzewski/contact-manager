import type { Group } from "@/db/db";
import { cn } from "@/lib/cn";
import { tintClass } from "@/components/tints";

export function GroupChip({ group, className }: { group: Group; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tintClass(group.color),
        className,
      )}
    >
      {group.name}
    </span>
  );
}
