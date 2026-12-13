import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";

interface CollapsibleCardProps {
  title: string;
  icon: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  keepMounted?: boolean;
  bodyClassName?: string;
  children: ReactNode;
}

export function CollapsibleCard({
  title,
  icon,
  badge,
  defaultOpen = false,
  keepMounted = false,
  bodyClassName = "border-t border-[var(--border-subtle)] p-3",
  children,
}: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="focus-visible:-outline-offset-2 flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] transition-[background-color] duration-150 ease-out hover:bg-[var(--bg-subtle)]/60"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-[var(--accent)]">{icon}</span>
          <span className="truncate">{title}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {badge}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ease-out ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {keepMounted ? (
        <div
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={bodyClassName}>{children}</div>
          </div>
        </div>
      ) : (
        open && <div className={bodyClassName}>{children}</div>
      )}
    </div>
  );
}
