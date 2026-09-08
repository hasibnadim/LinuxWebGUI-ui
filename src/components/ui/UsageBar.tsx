import { cn } from "../../lib/cn";
import { usageTone } from "../../lib/format";

export function UsageBar({
  value,
  className,
  showLabel = true,
}: {
  value: number;
  className?: string;
  showLabel?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, value || 0));
  const tone = usageTone(pct);
  const fill =
    tone === "success"
      ? "bg-success"
      : tone === "warning"
        ? "bg-warning"
        : "bg-danger";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex-1 h-2 rounded-full bg-surface-2 overflow-hidden border border-border">
        <div
          className={cn("h-full rounded-full transition-all duration-500", fill)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-mono text-muted w-12 text-right">
          {pct.toFixed(1)}%
        </span>
      )}
    </div>
  );
}
