import { cn } from '@/lib/utils';

export function NexoraLogo({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="var(--nexora-elevated)" />
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="14"
          stroke="var(--nexora-border)"
          strokeWidth="2"
        />
        <path
          d="M18 46V18L32 32L46 18V46"
          stroke="var(--nexora-accent)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="18" r="3.5" fill="var(--nexora-accent-secondary)" />
      </svg>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-tight text-text-primary">
            NEXORA <span className="text-accent">OS</span>
          </span>
        </div>
      )}
    </div>
  );
}
