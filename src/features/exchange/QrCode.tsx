import qrcode from "qrcode-generator";
import { useMemo } from "react";

/**
 * A QR code drawn as SVG squares from the module matrix (no HTML injection, works offline). The text is passed as
 * UTF-8 bytes, one character per byte, because the library's byte mode keeps only the low byte of each character.
 */
export function QrCode({
  text,
  label,
  size = 240,
}: {
  text: string;
  label: string;
  size?: number;
}) {
  const modules = useMemo(() => {
    const utf8 = Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join("");
    const qr = qrcode(0, "M");
    qr.addData(utf8, "Byte");
    qr.make();
    const count = qr.getModuleCount();
    const dark: [number, number][] = [];
    for (let r = 0; r < count; r++)
      for (let c = 0; c < count; c++) if (qr.isDark(r, c)) dark.push([c, r]);
    return { count, dark };
  }, [text]);
  const quiet = 4;
  const side = modules.count + quiet * 2;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${side} ${side}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="rounded-lg bg-white"
    >
      <path
        fill="#000"
        d={modules.dark.map(([x, y]) => `M${x + quiet} ${y + quiet}h1v1h-1z`).join("")}
      />
    </svg>
  );
}
