import { initials, type NameFields } from "@/domain/contact";
import { cn } from "@/lib/cn";
import { hash, tintNames, tints } from "./tints";
import { useAvatarUrl } from "./useObjectUrl";

interface AvatarProps {
  id: string;
  contact: NameFields & { avatarId?: string | undefined };
  size?: "sm" | "lg";
}

/** The photo when there is one, otherwise the initials on a tint picked by a hash of the id (stable colour). */
export function Avatar({ id, contact, size = "sm" }: AvatarProps) {
  const url = useAvatarUrl(contact.avatarId);
  const box = size === "sm" ? "size-10 text-sm" : "size-20 text-2xl";
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={cn("shrink-0 rounded-full object-cover", box)}
        width={size === "sm" ? 40 : 80}
        height={size === "sm" ? 40 : 80}
      />
    );
  }
  const tint = tintNames[hash(id) % tintNames.length] ?? "clay";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold select-none",
        box,
        tints[tint],
      )}
    >
      {initials(contact)}
    </span>
  );
}
