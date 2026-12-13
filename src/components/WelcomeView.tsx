import { ArrowRight } from "lucide-react";

export interface StarterItem {
  label: string;
  question: string;
}

interface WelcomeViewProps {
  title: string;
  logoSrc?: string;
  subtitle?: string;
  intro: string;
  starterPrompt?: string;
  starters?: StarterItem[];
  onSelectStarter?: (question: string) => void;
  maxWidthClassName?: string;
}

export function WelcomeView({
  title,
  logoSrc,
  subtitle,
  intro,
  starterPrompt,
  starters = [],
  onSelectStarter,
  maxWidthClassName = "max-w-3xl",
}: WelcomeViewProps) {
  const gridColsClass =
    starters.length > 2
      ? "@2xl:grid-cols-3"
      : starters.length === 2
        ? "@lg:grid-cols-2"
        : "";

  return (
    <main
      id="chat-main"
      tabIndex={-1}
      className="@container flex-1 overflow-y-auto px-4 py-5 sm:py-[clamp(1rem,6dvh,3.5rem)] sm:px-6"
    >
      <div className={`mx-auto ${maxWidthClassName} space-y-6 @2xl:space-y-8`}>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {logoSrc && (
              <img
                src={logoSrc}
                alt=""
                fetchPriority="high"
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 object-contain"
              />
            )}
            <div className="min-w-0 wrap-anywhere">
              <h1 className="text-balance text-2xl font-bold tracking-[-0.025em] text-[var(--text-primary)] @lg:text-4xl">
                {title}
              </h1>
              {subtitle && (
                <p className="tabular-nums text-xs font-medium text-[var(--accent)]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <p className="max-w-[65ch] text-pretty text-base leading-relaxed text-[var(--text-secondary)]">
            {intro}
          </p>
        </div>

        {starters.length > 0 && onSelectStarter && (
          <div className="space-y-3">
            {starterPrompt && (
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {starterPrompt}
              </p>
            )}
            <div className={`grid gap-2 @lg:gap-3 ${gridColsClass}`}>
              {starters.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => onSelectStarter(starter.question)}
                  className="group flex items-center justify-between gap-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 @2xl:py-4 text-left text-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-[border-color,background-color,transform] duration-150 ease-out hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] active:scale-[0.98]"
                >
                  <span className="wrap-anywhere text-balance">
                    {starter.label}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
