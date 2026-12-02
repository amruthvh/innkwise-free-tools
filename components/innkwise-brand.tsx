import type { HTMLAttributes } from "react";

type PointMarkProps = HTMLAttributes<SVGSVGElement> & {
  title?: string;
};

export function PointMark({ className = "", title, ...props }: PointMarkProps) {
  return (
    <svg viewBox="0 0 32 32" className={`ik-mark ${className}`} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} {...props}>
      {title ? <title>{title}</title> : null}
      <path d="M11 13h10v17H11Z" fill="var(--ik-bone)" stroke="none" />
      <path d="M11 13h10L11 20Z" fill="var(--ik-hot)" stroke="none" />
      <circle className="drip" cx="16" cy="6" r="4.2" fill="var(--ik-hot)" stroke="none" />
    </svg>
  );
}
export function BrandLockup({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <PointMark className={compact ? "h-6 w-6 shrink-0" : "h-8 w-8 shrink-0"} title="Innkwise" />
    </span>
  );
}
