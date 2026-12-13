import { ArrowRight, Link2 } from "lucide-react";
import type { ReactNode } from "react";
import { type AppId, getRelatedApps } from "../apps";
import { COMMON_UI_COPY } from "../copy";
import { CollapsibleCard } from "./CollapsibleCard";
import type { Language } from "./LanguageToggle";

export interface RelatedAppItem {
  title: string;
  description: string;
  href: string;
  iconSrc?: string;
  icon?: ReactNode;
}

type RelatedAppsPanelProps =
  | {
      currentApp: AppId;
      language: Language;
      title?: string;
      defaultOpen?: boolean;
    }
  | {
      title: string;
      items: RelatedAppItem[];
      defaultOpen?: boolean;
    };

export function RelatedAppsPanel(props: RelatedAppsPanelProps) {
  const title =
    "currentApp" in props
      ? (props.title ?? COMMON_UI_COPY[props.language].relatedApps)
      : props.title;
  const items =
    "currentApp" in props
      ? getRelatedApps(props.currentApp, props.language)
      : props.items;

  return (
    <CollapsibleCard
      title={title}
      icon={<Link2 className="h-4 w-4" />}
      defaultOpen={props.defaultOpen}
      keepMounted
      bodyClassName="space-y-2 border-t border-[var(--border-subtle)] p-2.5"
    >
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center justify-between gap-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 transition-[border-color,background-color] duration-150 ease-out hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {item.iconSrc ? (
              <img
                src={item.iconSrc}
                alt=""
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 object-contain"
              />
            ) : (
              item.icon && (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center text-[var(--accent)]">
                  {item.icon}
                </span>
              )
            )}
            <div className="min-w-0">
              <div
                translate="no"
                className="text-xs font-semibold text-[var(--text-primary)]"
              >
                {item.title}
              </div>
              <div className="text-[0.72rem] text-[var(--text-muted)]">
                {item.description}
              </div>
            </div>
          </div>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
        </a>
      ))}
    </CollapsibleCard>
  );
}
