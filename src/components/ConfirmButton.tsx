import { SquarePen } from "lucide-react";
import { useRef, useState } from "react";
import type { Language } from "./LanguageToggle";

export interface NewChatCopy {
  label: string;
  warning: string;
  confirmLabel: string;
  cancelLabel: string;
}

export const NEW_CHAT_COPY: Record<Language, NewChatCopy> = {
  fr: {
    label: "Nouveau chat",
    warning: "Un nouveau chat efface la conversation en cours.",
    confirmLabel: "Effacer",
    cancelLabel: "Annuler",
  },
  en: {
    label: "New chat",
    warning: "Starting a new chat clears the current conversation.",
    confirmLabel: "Clear",
    cancelLabel: "Cancel",
  },
};

interface ConfirmButtonProps {
  label: string;
  warning: string;
  confirmLabel: string;
  cancelLabel: string;
  disabled?: boolean;
  onConfirm: () => void;
}

export function ConfirmButton({
  label,
  warning,
  confirmLabel,
  cancelLabel,
  disabled = false,
  onConfirm,
}: ConfirmButtonProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dismiss = () => {
    setConfirmOpen(false);
    trigger.current?.focus();
  };
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div
      onKeyDown={(event) => {
        if (confirmOpen && event.key === "Escape") {
          event.preventDefault();
          dismiss();
        }
      }}
      className="space-y-2"
    >
      <button
        type="button"
        disabled={disabled}
        ref={trigger}
        aria-expanded={confirmOpen}
        onClick={() => setConfirmOpen((prev) => !prev)}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-[background-color,border-color,transform] duration-150 ease-out hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] active:scale-[0.98] disabled:opacity-45"
      >
        <SquarePen className="h-4 w-4 text-[var(--accent)]" />
        <span>{label}</span>
      </button>

      {confirmOpen && !disabled && (
        <div className="space-y-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs shadow-[var(--shadow-sm)]">
          <p className="leading-relaxed text-[var(--text-secondary)]">
            {warning}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                onConfirm();
              }}
              className="rounded bg-[var(--accent)] px-3 py-2 text-center text-xs font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--accent-hover)] active:scale-[0.96]"
            >
              {confirmLabel}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="rounded border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-center text-xs font-medium text-[var(--text-secondary)] transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--bg-subtle)] active:scale-[0.96]"
            >
              {cancelLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
