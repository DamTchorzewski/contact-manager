import { initials, type NameFields } from "@/domain/contact";
import { cn } from "@/lib/cn";

/** Six tints that keep AA contrast for the initials in both themes; picked by a hash of the id. */
const tints = [
  "bg-[#f3dcd4] text-[#7a2a1c] dark:bg-[#3a221c] dark:text-[#f3c3b5]",
  "bg-[#dbe7d3] text-[#2c4a22] dark:bg-[#1f2e1c] dark:text-[#c3dbb6]",
  "bg-[#d8e3f0] text-[#1f3d63] dark:bg-[#1a2636] dark:text-[#b9cfe9]",
  "bg-[#efe3c6] text-[#5c4410] dark:bg-[#2f2714] dark:text-[#e6d29f]",
  "bg-[#e6dbef] text-[#4b2a63] dark:bg-[#2a1f33] dark:text-[#d6c1e6]",
  "bg-[#d5ebe8] text-[#1d4c46] dark:bg-[#17302d] dark:text-[#b4dcd6]",
];

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

interface AvatarProps {
  id: string;
  contact: NameFields;
  size?: "sm" | "lg";
}

/** The initials on a tint; a photo replaces it from M2. */
export function Avatar({ id, contact, size = "sm" }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold select-none",
        size === "sm" ? "size-10 text-sm" : "size-20 text-2xl",
        tints[hash(id) % tints.length],
      )}
    >
      {initials(contact)}
    </span>
  );
}
