import { ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import { COMMON_UI_COPY } from "../copy";
import type { Language } from "./LanguageToggle";

interface ComposerNoticeBarProps {
  language: Language;
  disclaimer?: string;
  privacyLabel?: string;
  privacyDetails?: string;
  contactLabel?: string;
  onOpenContact?: () => void;
}

export function ComposerNoticeBar({
  language,
  disclaimer,
  privacyLabel,
  privacyDetails,
  contactLabel,
  onOpenContact,
}: ComposerNoticeBarProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dismiss = () => {
    setPrivacyOpen(false);
    trigger.current?.focus();
  };
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const common = COMMON_UI_COPY[language];

  return (
    <div
      onKeyDown={(event) => {
        if (privacyOpen && event.key === "Escape") {
          event.preventDefault();
          dismiss();
        }
      }}
      className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]"
    >
      <span>{disclaimer ?? common.aiDisclaimer}</span>

      <button
        type="button"
        ref={trigger}
        onClick={() => setPrivacyOpen((prev) => !prev)}
        aria-expanded={privacyOpen}
        className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-[var(--text-secondary)] underline underline-offset-2 transition-[color,background-color] duration-150 ease-out hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>{privacyLabel ?? common.privacy}</span>
      </button>

      {privacyOpen && (
        <div className="absolute right-0 bottom-8 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)] shadow-[var(--shadow-md)]">
          <p className="leading-relaxed">
            {privacyDetails ?? common.privacyDetails}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            {onOpenContact && contactLabel ? (
              <button
                type="button"
                onClick={() => {
                  dismiss();
                  onOpenContact();
                }}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {contactLabel}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={dismiss}
              className="rounded px-2 py-1 text-[var(--text-muted)] transition-[background-color,color] duration-150 ease-out hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {common.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
