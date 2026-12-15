import type { CadenceState } from "@/domain/interaction";

/**
 * A ring that empties as the next contact comes due: full right after a contact, empty on the due day. Decorative:
 * the same numbers are written next to it.
 */
export function CadenceRing({
  remaining,
  state,
  size = 112,
}: {
  remaining: number;
  state: CadenceState;
  size?: number;
}) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const color = state === "overdue" ? "var(--danger)" : "url(#ring-gradient)";
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 -rotate-90"
    >
      <defs>
        <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--ring)" />
        </linearGradient>
      </defs>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--line)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - (state === "overdue" ? 1 : Math.max(remaining, 0.02)))}
        className="transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
}
