import { safeHttpUrl } from "@/lib/url";

/** Known profile sites, matched by the host of the link. */
const services: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)gitlab\.com$/, "GitLab"],
  [/(^|\.)(x|twitter)\.com$/, "X"],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)threads\.(net|com)$/, "Threads"],
  [/(^|\.)bsky\.app$/, "Bluesky"],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "YouTube"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)behance\.net$/, "Behance"],
  [/(^|\.)dribbble\.com$/, "Dribbble"],
  [/(^|\.)t\.me$|(^|\.)telegram\.me$/, "Telegram"],
  [/(^|\.)wa\.me$/, "WhatsApp"],
];

export interface SocialLink {
  /** A safe http(s) address, or null when the text is not a link. */
  href: string | null;
  /** The service name, or the host for an unknown site. */
  service: string;
  /** What is shown: the handle or the path. */
  handle: string;
}

/** Reads a profile link the user typed: `github.com/ada` → GitHub, `ada`. */
export function socialLink(text: string): SocialLink {
  const href = safeHttpUrl(text);
  if (!href) return { href: null, service: "", handle: text.trim() };
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const service = services.find(([re]) => re.test(host))?.[1] ?? host;
  const path = decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, "");
  const handle = path ? path.replace(/^(in|company)\//, "") : host;
  return { href, service, handle };
}
