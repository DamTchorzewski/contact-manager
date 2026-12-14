/** Six tints that keep AA contrast for text in both themes: avatars (by a hash) and groups (by name). */
export const tints = {
  clay: "bg-[#f3dcd4] text-[#7a2a1c] dark:bg-[#3a221c] dark:text-[#f3c3b5]",
  moss: "bg-[#dbe7d3] text-[#2c4a22] dark:bg-[#1f2e1c] dark:text-[#c3dbb6]",
  sky: "bg-[#d8e3f0] text-[#1f3d63] dark:bg-[#1a2636] dark:text-[#b9cfe9]",
  honey: "bg-[#efe3c6] text-[#5c4410] dark:bg-[#2f2714] dark:text-[#e6d29f]",
  plum: "bg-[#e6dbef] text-[#4b2a63] dark:bg-[#2a1f33] dark:text-[#d6c1e6]",
  teal: "bg-[#d5ebe8] text-[#1d4c46] dark:bg-[#17302d] dark:text-[#b4dcd6]",
} as const;

export type Tint = keyof typeof tints;
export const tintNames = Object.keys(tints) as Tint[];

export function tintClass(name: string): string {
  return name in tints ? tints[name as Tint] : tints.clay;
}

export function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}
